import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  intervals, modes, prompts, answers, inputs, init, day, streak, field,
  conflict, usable, decklist, collect, shuffle, makeSession, startDaily,
  nextBox, grade, normalize, check, options
} from '../web/engine.js'

const words = JSON.parse(readFileSync(new URL('../web/vocab.json', import.meta.url), 'utf8'))
const find = term => words.find(w => w.word === term)
const ids = list => list.map(w => w.id)
const allState = () => ({ ...init(), deck: 'all' })
const roundTrip = state => JSON.parse(JSON.stringify(state))

test('catalog has 1,700 unique indexed words, including 800 core words', () => {
  assert.equal(words.length, 1700)
  assert.equal(new Set(words.map(w => normalize(w.word))).size, words.length)
  assert.equal(words.filter(w => w.core).length, 800)
  words.forEach((w, index) => {
    assert.equal(w.id, index, w.word)
    assert.equal(typeof w.core, 'boolean')
    assert.ok(Number.isInteger(w.page) && w.page > 0, w.word)
    assert.equal(Number.isInteger(w.corePage) && w.corePage > 0, w.core, w.word)
    for (const key of ['word', 'pos', 'def', 'zh', 'sentence']) {
      assert.ok(typeof w[key] === 'string' && w[key].trim(), w.word + ' / ' + key)
    }
    assert.match(w.zh, /\p{Script=Han}/u, w.word)
    for (const key of ['syn', 'ant']) assert.equal(typeof w[key], 'string', w.word)
    const parts = w.sentence.split('~')
    assert.equal(parts.length, 3, w.word)
    assert.equal(parts[1], w.word, w.word)
    assert.ok((parts[0] + parts[2]).trim().length > 0, w.word)
  })
})

test('combining decks preserves one copy of each term and multiple senses', () => {
  const state = init()
  const core = decklist(state, words, 'core')
  const extra = decklist(state, words, 'extra')
  const both = decklist(state, words, 'both')
  assert.equal(core.length, 800)
  assert.equal(extra.length, 900)
  assert.deepEqual(new Set(ids([...core, ...extra])), new Set(ids(both)))
  assert.equal(both.length, 1700)
  assert.deepEqual(ids(both), ids(decklist(state, words, 'all')))
  const contract = both.find(w => w.word === 'contract')
  assert.match(contract.zh, /收缩/)
  assert.match(contract.zh, /合同/)
  assert.match(contract.zh, /感染/)
})

test('custom decks and bookmarks ignore duplicate and unknown IDs', () => {
  const state = init()
  state.custom.push({ id: 'my-deck', ids: [4, 0, 4, 999999] })
  state.stars = [1, 1, 2]
  assert.deepEqual(new Set(ids(decklist(state, words, 'my-deck'))), new Set([0, 4]))
  assert.equal(decklist(state, words, 'my-deck').length, 2)
  assert.deepEqual(ids(decklist(state, words, 'saved')), [1, 2])
  assert.deepEqual(decklist(state, words, 'deleted'), [])
  assert.deepEqual(ids(collect(state, words, 'saved', 'core')), [2])
  assert.deepEqual(init().custom, [])
  assert.deepEqual(init().stars, [])
})

test('every built-in preset can start a playable session with supported fields', () => {
  const used = new Set()
  for (const p of modes) {
    assert.ok(p.hints.length && p.hints.every(h => h in prompts), p.name)
    assert.ok(p.answer in answers && p.input in inputs, p.name)
    assert.equal(conflict(p), '', p.name)
    const state = { ...init(), preset: p }
    const session = makeSession(state, words)
    assert.ok(session, p.name)
    assert.equal(session.q.length, state.count)
    assert.equal(new Set(session.q).size, session.q.length)
    for (const id of session.q) {
      const w = words[id]
      assert.ok(w.core && usable(w, p), p.name)
      assert.ok(check(w, p, w[field(p)]), p.name + ' / ' + w.word)
    }
    used.add(p.input)
  }
  assert.deepEqual(used, new Set(['text', 'choice', 'flip', 'blank', 'match']))
})

test('custom presets accept combined hints and reject direct answer leaks', () => {
  const p = { hints: ['first', 'zh', 'audio', 'sentence'], answer: 'word', input: 'text' }
  assert.equal(conflict(p), '')
  assert.ok(usable(find('alleviate'), p))
  assert.ok(conflict({ ...p, hints: [] }))
  assert.ok(conflict({ ...p, hints: ['word', 'first'] }))
  assert.ok(conflict({ ...p, hints: ['word'], answer: 'context' }))
  assert.ok(conflict({ ...p, hints: ['word'], answer: 'def', input: 'blank' }))
  assert.ok(conflict({ ...p, hints: ['first'], input: 'match' }))
  assert.equal(field({ answer: 'context' }), 'word')
  const state = init()
  state.presets.push(p)
  assert.deepEqual(roundTrip(state).presets, [p])
})

test('sparse vocabulary fields are filtered instead of shown as empty questions', () => {
  const p = { hints: ['word'], answer: 'ant', input: 'choice' }
  const available = collect(allState(), words, 'all', 'all', p)
  assert.ok(available.length > 0)
  assert.equal(available.length, words.filter(w => w.ant).length)
  assert.ok(available.every(w => w.ant))
  assert.ok(!usable({ ...words[0], syn: '' }, { ...p, hints: ['syn'] }))
  assert.equal(makeSession({ ...allState(), preset: p }, words, 'all', [words.length]), null)
})

test('spelling and context require the whole word or phrase, not a near miss', () => {
  for (const answer of ['word', 'context']) {
    const p = { answer }
    assert.equal(check(find('alleviate'), p, '  AlLeViAtE '), true)
    for (const wrong of ['', 'alleviat', 'alleviates', 'alleviate.', 'ease', '减轻']) {
      assert.equal(check(find('alleviate'), p, wrong), false, wrong)
    }
    assert.ok(check(find('account for'), p, 'account for'))
    assert.ok(!check(find('account for'), p, 'account'))
  }
})

test('meanings accept individual senses and normalized equivalents', () => {
  const w = find('abrupt')
  assert.ok(check(w, { answer: 'def' }, 'CURT   in speech.'))
  assert.ok(check(w, { answer: 'def' }, w.syn))
  assert.ok(check(w, { answer: 'zh' }, '唐突的。'))
  assert.ok(check(w, { answer: 'zh' }, '突然的'))
  assert.ok(check(w, { answer: 'syn' }, 'sudden'))
  assert.ok(check(w, { answer: 'ant' }, 'gradual'))
  assert.ok(!check(w, { answer: 'syn' }, w.ant))
  assert.ok(!check(w, { answer: 'def' }, '   '))
  assert.ok(!check(w, { answer: 'zh' }, '突然地'))
  assert.equal(normalize('ＩＴ’Ｓ   GOOD!'), "it's good")
})

test('multiple choice uses unique answers and never mutates source order', () => {
  const before = ids(words)
  for (const answer of Object.keys(answers)) {
    const p = { answer }
    const w = find('abrupt')
    const choices = options(words, w, p)
    assert.equal(choices.length, 4)
    assert.equal(new Set(choices).size, 4)
    assert.ok(choices.includes(w[field(p)]))
    assert.ok(choices.every(Boolean))
  }
  assert.deepEqual(ids(shuffle(words)).sort((a, b) => a - b), before)
  assert.deepEqual(ids(words), before)
})

test('matching needs two cards and empty study queues return no session', () => {
  const state = allState()
  state.preset = modes.find(p => p.input === 'match')
  assert.equal(makeSession(state, words, 'daily', [1]), null)
  assert.deepEqual(makeSession(state, words, 'daily', [1, 0]).q, [1, 0])
  for (const mode of ['saved', 'missed', 'due']) {
    assert.equal(makeSession(state, words, mode), null)
  }
})

test('review scheduling uses five bounded boxes with 1, 2, 4, 9, 14 day intervals', () => {
  assert.deepEqual(intervals.slice(1), [1, 2, 4, 9, 14])
  assert.equal(nextBox(undefined, 0), 1)
  assert.equal(nextBox({ box: 3 }, 0), 2)
  assert.equal(nextBox({ box: 3 }, 1), 3)
  assert.equal(nextBox({ box: 3 }, 2), 4)
  assert.equal(nextBox({ box: 3 }, 3), 5)
  assert.equal(nextBox({ box: 5 }, 2), 5)
  assert.equal(nextBox({ box: 4 }, 3), 5)
  const state = allState()
  for (const [rate, box] of [[1, 1], [2, 2], [2, 3], [2, 4], [2, 5], [0, 4]]) {
    state.session = makeSession(state, words, 'all', [0])
    grade(state, 0, rate)
    assert.equal(state.cards[0].box, box)
    assert.equal(state.cards[0].due, day(intervals[box]))
  }
})

test('a miss is due for immediate practice and a retry preserves historical misses', () => {
  const st = allState()
  st.session = makeSession(st, words, 'all', [0, 1, 2])
  grade(st, 1, 0)
  assert.deepEqual(st.session.q, [0, 2])
  assert.deepEqual(st.session.retry, [1])
  assert.deepEqual(ids(collect(st, words, 'missed')), [1])
  assert.equal(collect(st, words, 'daily')[0].id, 1)
  assert.equal(collect(st, words, 'new').length, words.length - 1)
  assert.equal(st.cards[1].wrong, true)
  st.session = makeSession(st, words, 'missed', st.session.retry)
  grade(st, 1, 2)
  assert.equal(st.cards[1].wrong, false)
  assert.equal(st.cards[1].miss, 1)
  assert.equal(st.cards[1].seen, 2)
  assert.deepEqual(collect(st, words, 'missed'), [])
  assert.deepEqual(st.days[day()], { n: 2, hits: 1, fresh: 1, ids: [1] })
})

test('daily order favors repeated mistakes, due reviews, then new words', () => {
  const st = allState()
  const record = { box: 3, due: day(1), miss: 0, seen: 8, wrong: false }
  st.cards = {
    0: { ...record },
    1: { ...record, due: day() },
    2: { ...record, miss: 2, wrong: true },
    3: { ...record, miss: 6, wrong: true },
    4: { ...record, due: day(-2), miss: 3 }
  }
  const sample = words.slice(0, 6)
  assert.deepEqual(ids(collect(st, sample)), [3, 2, 4, 1, 5])
  assert.deepEqual(ids(collect(st, sample, 'due')), [4, 1])
  assert.deepEqual(ids(collect(st, sample, 'new')), [5])
  assert.deepEqual(ids(collect(st, sample, 'missed')), [3, 2])
  assert.deepEqual(ids(collect(st, sample, 'box1')), [5])
  assert.equal(collect(st, sample, 'all').length, 6)
})

test('a serialized session resumes with the same queue, history, and counters', () => {
  const st = init()
  st.count = 4
  st.session = startDaily(st, words)
  const [a, b, c, d] = st.session.ids
  grade(st, a, 2)
  grade(st, b, 0)
  const restored = roundTrip(st)
  assert.deepEqual(restored, st)
  assert.deepEqual(restored.session.q, [c, d])
  assert.deepEqual(restored.session.retry, [b])
  assert.deepEqual(restored.session.history, [{ id: a, ok: true }, { id: b, ok: false }])
  grade(restored, c, 3)
  grade(restored, d, 1)
  assert.equal(restored.session.done, 4)
  assert.equal(restored.session.correct, 3)
  assert.equal(restored.session.q.length, 0)
  assert.equal(restored.days[day()].fresh, 4)
  assert.equal(restored.days[day()].hits / restored.days[day()].n, 0.75)
  assert.deepEqual(st.session.q, [c, d])
})

test('streaks allow today to be unfinished and stop at a missed day', () => {
  assert.equal(streak({}), 0)
  const days = { [day(-1)]: {}, [day(-2)]: {}, [day(-4)]: {} }
  assert.equal(streak(days), 2)
  days[day()] = {}
  assert.equal(streak(days), 3)
  assert.equal(day(1, new Date(2024, 1, 28, 12)), '2024-02-29')
  assert.equal(day(1, new Date(2025, 11, 31, 12)), '2026-01-01')
})
