// GPA, honors and course-grade maths based on the UoPeople catalog scale.

export function letterFor(percent, scale) {
  const p = Number(percent); // no rounding: the catalog lists integer ranges only
  return scale.find((s) => p >= s.min) ?? scale[scale.length - 1];
}

export function pointsFor(letter, scale) {
  return scale.find((s) => s.letter === letter)?.points ?? null;
}

/** CGPA = sum(points x credits) / sum(credits). Entries without a letter grade are skipped. */
export function gpa(entries, scale) {
  let pts = 0, cr = 0;
  for (const e of entries) {
    const p = pointsFor(e.grade, scale);
    if (p === null || !(e.credits > 0)) continue;
    pts += p * e.credits;
    cr += e.credits;
  }
  return cr ? { gpa: pts / cr, credits: cr, points: pts } : { gpa: null, credits: 0, points: 0 };
}

export function honorFor(cgpa, degree, honors) {
  const list = honors[degree] ?? [];
  return list.find((h) => cgpa >= h.min) ?? null;
}

/** Average grade points needed on the remaining credits to reach a target CGPA. */
export function requiredAverage(currentGpa, creditsDone, target, creditsLeft) {
  if (!(creditsLeft > 0)) return null;
  return (target * (creditsDone + creditsLeft) - currentGpa * creditsDone) / creditsLeft;
}
