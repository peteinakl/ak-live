// Instanced, north-facing models in metres. One geometry per fleet, shared by
// every observation. Cross-sections run from stern to bow along the Y axis.
function model(draw) {
  const vertices = [], colors = [];
  function triangle(a, b, c, color) {
    vertices.push(...a, ...b, ...c);
    const rgb = color.match(/../g).map(channel => parseInt(channel, 16) / 255);
    colors.push(...rgb, ...rgb, ...rgb);
  }
  function body(color, bottom, top, stations, x = 0) {
    let previous;
    for (const [y, halfWidth, height = top, centre = x] of stations) {
      const section = [[centre-halfWidth,y,bottom], [centre+halfWidth,y,bottom],
        [centre+halfWidth,y,height], [centre-halfWidth,y,height]];
      if (previous) {
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          triangle(previous[i], section[i], section[j], color);
          triangle(previous[i], section[j], previous[j], color);
        }
      } else {
        triangle(section[0], section[1], section[2], color);
        triangle(section[0], section[2], section[3], color);
      }
      previous = section;
    }
    triangle(previous[2], previous[1], previous[0], color);
    triangle(previous[3], previous[2], previous[0], color);
  }
  const box = (color, width, start, end, low, high, x) =>
    body(color, low, high, [[start,width/2],[end,width/2]], x);
  draw(body, box);
  return {
    positions: { size: 3, value: new Float32Array(vertices) },
    colors: { size: 3, value: new Float32Array(colors) },
  };
}

const glass = '092641', white = 'edfaff', blue = '119eff', gold = 'ff9a19', teal = '00efc6';
const models = {
  bus: model((body, box) => {
    box('04172e', 2.5, -6, 6, 0, .5);
    box(blue, 2.55, -6, 6, .5, 1.4);
    box(glass, 2.5, -6, 6, 1.4, 2.8);
    for (let y = -5; y < 5; y += 1.65) box(blue, 2.54, y, y+.1, 1.4, 2.8);
    box(blue, 2.55, -6, 5.6, 2.8, 3.1);
    box(white, 2.5, 4.7, 5.6, 3.1, 3.2);
    box('aedfff', 1.7, -4, -.8, 3.1, 3.35);
    for (const x of [-.94, .94]) {
      box('ff4532', .4, -6.06, -6, .65, 1.25, x);
      box('fffab3', .45, 6, 6.06, .65, 1.2, x);
      for (const y of [-3.8,3.8]) box('05152a', .7, y-.48, y+.48, 0, .9, x);
    }
  }),
  train: model((body, box) => {
    for (const y of [-24,0,24]) {
      box('152638', 2.7, y-11.7, y+11.7, 0, 3.6);
      box(white, 2.8, y-11.7, y+11.7, .5, 1.8);
      box(gold, 2.85, y-11.7, y+11.7, 3, 3.8);
      for (const d of [-7,7]) {
        box(gold, 2.82, y+d-1, y+d+1, .6, 3.3);
        box('ffe5ae', 2, y+d-2, y+d+2, 3.8, 4);
      }
    }
    body(gold, .5, 3.8, [[35.7,1.4],[37.5,1,2]]);
    box(white, 2.6, 34, 35.7, 3.8, 3.95);
  }),
  ferry: model((body, box) => {
    for (const x of [-3.5,3.5]) {
      body(teal, 0, 2, [[-16,1.25],[10,1.25],[16,.1,3]], x);
    }
    body(white, 1.8, 2.5, [[-15,4.8],[10,4.8],[14,3.6]]);
    body(glass, 2.5, 5, [[-12,4.4],[8,4.4],[11,3.3]]);
    box(teal, 9.2, -12, 10, 5, 5.5);
    box(white, 6.8, -7, 8, 5.5, 6);
    box(glass, 7.6, 4, 9, 6, 7.7);
    box(teal, 8, 3.7, 9.3, 7.7, 8.1);
    box(white, .45, 5, 5.5, 8.1, 10);
    box(white, 3, 5, 5.5, 10, 10.4);
    for (const x of [-4.15,4.15]) box(white, .2, -11, 3, 5.5, 6, x);
    for (let y = -11; y <= 7; y += 2) box(teal, 8.88, y, y+.14, 2.5, 5);
    for (const x of [-2,2]) box('157877', 1.3, -7, -4, 6, 7, x);
  }),
  aircraft: model((body, box) => {
    body(white, 1, 4, [[-19,.25],[-12,1.8],[14,1.8],[18,1.2,3],[19,.3,2]]);
    body(glass, 3, 4.1, [[14,1.76],[16,1.55,3.7]]);
    body(gold, 2, 8, [[-18,.3],[-16,.3],[-11,.35,3]]);
    for (const side of [-1,1]) {
      // Swept wings narrow towards the tips.
      body('ffd284', 2, 2.55, [
        [-10, .1, 2.55, side*17.8], [-8, 2, 2.55, side*16],
        [-3, 5.5, 2.55, side*7], [0, 3, 2.55, side*4.5], [4, .1, 2.55, side*1.6],
      ]);
      box(gold, 2.1, 0, 5, .3, 2.3, side*6);
    }
    body(gold, 3, 3.5, [[-18,7],[-16,7],[-12,1]]);
  }),
};

// Twin wakes only appear once consecutive fresh observations establish motion.
const wake = model(body => {
  for (const side of [-1,1]) {
    body('b4faff', 0, .1, [
      [-55,.05,.1,side*12], [-32,.65,.1,side*7], [-16,1.1,.1,side*3.5],
    ]);
    body('dbffff', 0, .1, [
      [-38,.05,.1,side*15], [-16,.52,.1,side*9], [9,.05,.1,side*4.8],
    ]);
  }
});

const dimensions = { bus: [12, 22], train: [73.2, 68], ferry: [32, 49], aircraft: [38, 39] };
export function modelScale(mode, zoom) {
  const [length, minPixels] = dimensions[mode];
  const metresPerPixel = 40075017 * Math.cos(36.85 * Math.PI / 180) / (512 * 2 ** zoom);
  const density = Math.min(1, Math.max(.3, (zoom - 9) / 6));
  return Math.max(1, density * minPixels * metresPerPixel / length);
}

export function fleetLayers(groups, visible, zoom) {
  const now = Date.now();
  const faded = d => d.positionQuality === 'rejected' || !d.timestamp || now - d.timestamp > 120000;
  const layers = Object.entries(groups).map(([mode, data]) => {
    const common = { data, visible, pickable: true, getPosition: d => d.position };
    if (mode === 'unknown') return new deck.ScatterplotLayer({
      ...common, id: 'transport-unknown', radiusUnits: 'pixels', getRadius: 3,
      getFillColor: d => [201,218,232,faded(d) ? 55 : 185],
      stroked: true, lineWidthUnits: 'pixels', getLineColor: [10,29,45,180],
    });
    return new deck.SimpleMeshLayer({
      ...common, id: mode === 'aircraft' ? 'aircraft-model' : 'transport-' + mode,
      mesh: models[mode], sizeScale: modelScale(mode, zoom),
      getOrientation: d => [0, -(d.heading ?? d.bearing), 0],
      getColor: d => [255,255,255,faded(d) ? 75 : 255],
      material: { ambient: .66, diffuse: .48, shininess: 12, specularColor: [12,18,24] },
    });
  });
  if (groups.ferry) {
    layers.unshift(new deck.SimpleMeshLayer({
      id: 'ferry-wakes', mesh: wake, visible, pickable: false, material: false,
      data: groups.ferry.filter(d => !faded(d) && d.speed > 1.4),
      sizeScale: modelScale('ferry', zoom), getPosition: d => d.position,
      getOrientation: d => [0, -d.bearing, 0], getColor: [255,255,255,135],
    }));
  }
  return layers;
}
