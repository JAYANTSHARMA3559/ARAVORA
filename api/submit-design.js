import { handleSubmitDesign } from '../lib/http-helpers.js';

export default async function handler(req, res) {
  return handleSubmitDesign(req, res, process.env);
}
