function makeCore(A) {
  const BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
  const mod = (x, m) => ((x % m) + m) % m;

  // Geocentric apparent ecliptic-of-date longitude (tropical) for a body
  function eclLon(body, time) {
    const g = A.GeoVector(body, time, true);
    const v = A.RotateVector(A.Rotation_EQJ_ECT(time), g);
    const s = A.SphereFromVector(v);
    return { lon: mod(s.lon, 360), lat: s.lat };
  }

  // Constellation of a point on the ecliptic of date
  function eclPointCon(time, rot, lon) {
    const v = A.VectorFromSphere(new A.Spherical(0, lon, 1), time);
    const e = A.EquatorFromVector(A.RotateVector(rot, v));
    return A.Constellation(e.ra, e.dec).symbol;
  }

  // Constellation sectors along the ecliptic of date (true widths for that epoch)
  function eclipticSectors(time) {
    const rot = A.Rotation_ECT_EQJ(time);
    const step = 0.25, seg = [];
    let cur = eclPointCon(time, rot, 0), start = 0;
    for (let l = step; l <= 360 + 1e-9; l += step) {
      const c = eclPointCon(time, rot, l % 360);
      if (c !== cur) {
        // refine boundary by bisection
        let a = l - step, b = l;
        for (let i = 0; i < 12; i++) { const m = (a + b) / 2; (eclPointCon(time, rot, m % 360) === cur) ? a = m : b = m; }
        seg.push({ con: cur, start, end: (a + b) / 2 });
        cur = c; start = (a + b) / 2;
      }
    }
    // merge wrap-around segment
    if (seg.length && seg[0].con === cur) seg[0].start = start - 360; else seg.push({ con: cur, start, end: 360 });
    return seg.map(s => ({ ...s, width: s.end - s.start }));
  }

  // Ascendant: ecliptic point on the eastern horizon
  function ascendant(time, obs) {
    const rot = A.CombineRotation(A.Rotation_ECT_EQD(time), A.Rotation_EQD_HOR(time, obs));
    const altAz = lon => {
      const h = A.HorizonFromVector(A.RotateVector(rot, A.VectorFromSphere(new A.Spherical(0, lon, 1), time)), null);
      return { alt: h.lat, az: h.lon };
    };
    let prev = altAz(0);
    for (let l = 1; l <= 360; l++) {
      const p = altAz(l % 360);
      if (prev.alt * p.alt <= 0) {
        let a = l - 1, b = l, fa = prev.alt;
        for (let i = 0; i < 30; i++) {
          const m = (a + b) / 2, fm = altAz(m % 360).alt;
          if (fa * fm <= 0) b = m; else { a = m; fa = fm; }
        }
        const lon = mod((a + b) / 2, 360), q = altAz(lon);
        if (q.az > 0 && q.az < 180) return { lon, con: eclPointCon(time, A.Rotation_ECT_EQJ(time), lon) };
      }
      prev = p;
    }
    return null; // circumpolar ecliptic edge case (polar latitudes)
  }

  function chart(dateUTC, lat, lon) {
    const time = A.MakeTime(dateUTC);
    const obs = new A.Observer(lat, lon, 0);
    const bodies = BODIES.map(b => {
      const topoJ = A.Equator(b, time, obs, false, true);      // J2000, topocentric
      const topoD = A.Equator(b, time, obs, true, true);       // of date, for horizon
      const hor = A.Horizon(time, obs, topoD.ra, topoD.dec, 'normal');
      const e = eclLon(b, time);
      return {
        body: b, lon: e.lon, lat: e.lat, sign: Math.floor(e.lon / 30),
        con: A.Constellation(topoJ.ra, topoJ.dec).symbol, alt: hor.altitude, az: hor.azimuth,
        ra: topoJ.ra, dec: topoJ.dec
      };
    });
    return { time, bodies, asc: ascendant(time, obs), sectors: eclipticSectors(time) };
  }

  // Sun's real constellation and tropical sign through a calendar year (UT noon samples)
  function sunYear(year) {
    const out = { real: [], trop: [] };
    const push = (arr, key, d) => { const L = arr[arr.length - 1]; if (L && L.key === key) L.end = d; else arr.push({ key, start: d, end: d }); };
    const days = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 864e5;
    for (let i = 0; i < days; i++) {
      const t = A.MakeTime(new Date(Date.UTC(year, 0, 1 + i, 12)));
      const eq = A.Equator('Sun', t, new A.Observer(0, 0, 0), false, true);
      push(out.real, A.Constellation(eq.ra, eq.dec).symbol, i);
      push(out.trop, Math.floor(eclLon('Sun', t).lon / 30), i);
    }
    out.days = days;
    return out;
  }

  return { chart, sunYear, BODIES };
}
