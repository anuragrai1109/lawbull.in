function parseCsv(source){
  const rows=[];
  let row=[], value='', quoted=false;
  const input=source.replace(/^\uFEFF/,'')+'\n';
  for(let index=0;index<input.length;index++){
    const character=input[index];
    if(character==='"'){
      if(quoted&&input[index+1]==='"'){value+='"';index++}
      else quoted=!quoted;
    }else if(!quoted&&[',',';','\n'].includes(character)){
      row.push(value.trim());value='';
      if(character==='\n'){if(row.some(Boolean))rows.push(row);row=[]}
    }else value+=character;
  }
  if(quoted)throw new Error('Unclosed CSV field');
  return rows;
}
async function firstWorksheet(file){
  const view=new DataView(await file.arrayBuffer());
  let directoryEnd=view.byteLength-22;
  while(directoryEnd>=0&&view.getUint32(directoryEnd,true)!==0x06054b50)directoryEnd--;
  if(directoryEnd<0)throw new Error('Invalid Excel archive');
  const decoder=new TextDecoder();
  const entries=new Map();
  const count=view.getUint16(directoryEnd+10,true);
  let cursor=view.getUint32(directoryEnd+16,true);
  for(let index=0;index<count;index++){
    if(view.getUint32(cursor,true)!==0x02014b50)throw new Error('Invalid Excel archive entry');
    const nameLength=view.getUint16(cursor+28,true);
    const name=decoder.decode(new Uint8Array(view.buffer,cursor+46,nameLength));
    entries.set(name,{
      method:view.getUint16(cursor+10,true), size:view.getUint32(cursor+20,true),
      expanded:view.getUint32(cursor+24,true), offset:view.getUint32(cursor+42,true)
    });
    cursor+=46+nameLength+view.getUint16(cursor+30,true)+view.getUint16(cursor+32,true);
  }
  async function xml(path){
    const entry=entries.get(path);
    if(!entry)throw new Error('Missing Excel entry');
    if(entry.expanded>2_000_000)throw new Error('Excel sheet exceeds preview limits');
    const start=entry.offset+30+view.getUint16(entry.offset+26,true)+view.getUint16(entry.offset+28,true);
    const bytes=new Uint8Array(view.buffer,start,entry.size);
    let output=bytes;
    if(entry.method===8){
      const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const chunks=[];
      let expanded=0;
      try{
        for(let chunk=await reader.read();!chunk.done;chunk=await reader.read()){
          expanded+=chunk.value.byteLength;
          if(expanded>2_000_000)throw new Error('Excel sheet exceeds preview limits');
          chunks.push(chunk.value);
        }
      }finally{await reader.cancel()}
      output=await new Blob(chunks).arrayBuffer();
    }else if(entry.method!==0)throw new Error('Unsupported Excel compression');
    const document=new DOMParser().parseFromString(decoder.decode(output),'application/xml');
    if(document.querySelector('parsererror'))throw new Error('Invalid Excel sheet');
    return document;
  }
  const workbook=await xml('xl/workbook.xml');
  const relations=await xml('xl/_rels/workbook.xml.rels');
  const sheetId=workbook.querySelector('sheet')?.getAttribute('r:id');
  const relation=[...relations.querySelectorAll('Relationship')].find(item=>item.getAttribute('Id')===sheetId);
  const path=relation?.getAttribute('Target');
  if(!path)throw new Error('No worksheet found');
  const [sheet, strings]=await Promise.all([
    xml(path.startsWith('/')?path.slice(1):'xl/'+path),
    entries.has('xl/sharedStrings.xml')?xml('xl/sharedStrings.xml'):null
  ]);
  const joinedText=node=>[...node.querySelectorAll('t')].map(item=>item.textContent).join('');
  const shared=strings?[...strings.querySelectorAll('si')].map(joinedText):[];
  return [...sheet.querySelectorAll('sheetData row')].map(row=>{
    const values=[];
    for(const cell of row.querySelectorAll('c')){
      const letters=cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0]??'A';
      const column=[...letters].reduce((offset,letter)=>offset*26+letter.charCodeAt(0)-64,0)-1;
      const value=cell.querySelector('v')?.textContent??'';
      const type=cell.getAttribute('t');
      values[column]=type==='s'?shared[Number(value)]??'':type==='inlineStr'?joinedText(cell):value;
    }
    return values;
  }).filter(row=>row.some(Boolean));
}

function extractRegistrations(rows) {
  const headings = rows[0] ?? [];
  const column = headings.findIndex(value =>
    /^(?:vehicle(?:registration)?(?:number|no)|registration(?:number|no))$/i.test((value ?? '').replace(/[\s_-]/g,'')));
  return (column >= 0 ? rows.slice(1) : rows)
    .map(row => row[Math.max(column, 0)] ?? '')
    .filter(value => value.trim());
}
