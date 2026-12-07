import { eventOffset, eventPitches } from './score.mjs';

export function createRound(lesson, startMeasure = 0) {
  const events = lesson.bars.flat();
  const startEvent = eventOffset(lesson, startMeasure);
  return {
    events,
    startMeasure,
    startEvent,
    playable: events.flatMap((event, index) => index >= startEvent && eventPitches(event).length && !event[3]?.tie ? [index] : []),
    index: 0,
    accepted: [],
    missed: false,
    firstTry: 0,
    streak: 0,
    bestStreak: 0,
    mistakes: 0,
  };
}

export function remainingPitches(round) {
  const event = round.events[round.playable[round.index]];
  return event ? eventPitches(event).filter((pitch) => !round.accepted.includes(pitch)) : [];
}

export function playPitch(round, pitch) {
  if (round.index === round.playable.length || round.accepted.includes(pitch)) return 'ignored';
  const remaining = remainingPitches(round);
  if (!remaining.includes(pitch)) {
    round.missed = true;
    round.mistakes += 1;
    round.streak = 0;
    return 'wrong';
  }
  if (remaining.length > 1) {
    round.accepted.push(pitch);
    return 'partial';
  }
  if (!round.missed) {
    round.firstTry += 1;
    round.streak += 1;
    round.bestStreak = Math.max(round.bestStreak, round.streak);
  }
  round.index += 1;
  round.accepted = [];
  round.missed = false;
  return round.index === round.playable.length ? 'finished' : 'correct';
}

export function accuracy(round) {
  return round.index ? Math.round(round.firstTry / round.index * 100) : null;
}
