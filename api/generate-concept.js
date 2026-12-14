import { handleGenerateConcept } from '../lib/http-helpers.js';

export default async function handler(req, res) {
  return handleGenerateConcept(req, res, process.env);
}
