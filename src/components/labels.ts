import type { PartOfSpeech } from '../types'

export const POS_LABEL: Record<PartOfSpeech, string> = {
  noun: 'noun',
  pronoun: 'pronoun',
  verb1: 'verb · group I',
  verb2: 'verb · group II',
  verb3: 'verb · group III',
  'i-adj': 'い-adjective',
  'na-adj': 'な-adjective',
  adverb: 'adverb',
  counter: 'counter',
  particle: 'particle',
  conjunction: 'conjunction',
  expression: 'expression',
  other: 'other',
}
