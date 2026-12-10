/*
 * Clean Google OAuth callback URI for LawBull.
 * Configure Google redirect URI as https://www.lawbull.in/api/google-seo-oauth-callback
 */
'use strict';
module.exports = function handler(req, res) {
  const url = new URL(req.url, 'https://www.lawbull.in');
  url.searchParams.set('action', 'callback');
  req.url = '/api/google-seo-oauth?' + url.searchParams.toString();
  return require('./google-seo-oauth')(req, res);
};
