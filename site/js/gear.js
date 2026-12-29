/* Guttet Observatory: the rental shelf. Names, night prices in CHF and the figures the
   rig builder calculates with (weights in kg, focal lengths and sensors in mm, pixels in µm). */
window.GUTTET_GEAR = {
  groups: [
    { id: 'mount', pick: 'one', items: [
      { id: 'am3', name: 'ZWO AM3 RedCat Edition', price: 55, payload: 8 },
      { id: 'am5', name: 'ZWO AM5', price: 75, payload: 13 },
      { id: 'tc40', name: 'ZWO TC40', price: 15, auto: true },      // goes out with every mount
    ] },
    { id: 'scope', pick: 'one', items: [
      { id: 'cat51', name: 'William Optics SpaceCat 51 WIFD', price: 40, focal: 250, aperture: 51, weight: 2.4 },
      { id: 'mak127', name: 'Sky-Watcher Skymax 127', price: 20, focal: 1500, aperture: 127, weight: 3.3 },
      { id: 'mak180', name: 'Sky-Watcher Skymax 180 PRO', price: 45, focal: 2700, aperture: 180, weight: 7.8 },
      { id: 'c8', name: 'Celestron C8 XLT', price: 50, focal: 2032, aperture: 203.2, weight: 5.7 },
    ] },
    { id: 'camera', pick: 'one', items: [
      { id: 'c678', name: 'ZWO ASI678MC', price: 15, sensorW: 7.7, sensorH: 4.3, pixel: 2.0 },
      { id: 'c585', name: 'ZWO ASI585MC Air', price: 35, sensorW: 11.2, sensorH: 6.3, pixel: 2.9 },
    ] },
    { id: 'extra', pick: 'many', items: [
      { id: 'asiair', name: 'ZWO ASIAIR Plus', price: 15 },
      { id: 'guide', name: 'ZWO Mini Guide Scope 30/120 mm', price: 8 },
    ] },
  ],
  kits: [
    { id: 'first', set: { mount: 'am3', scope: 'mak127', camera: 'c678', extra: ['asiair'] } },
    { id: 'deep', set: { mount: 'am3', scope: 'cat51', camera: 'c585', extra: [] } },
    { id: 'planet', set: { mount: 'am5', scope: 'mak180', camera: 'c678', extra: ['asiair'] } },
    { id: 'all', set: { mount: 'am5', scope: 'c8', camera: 'c678', extra: ['asiair'] } },
  ],
  // ids of the items that have a photograph in images/ (gear-<id>.webp); the others show none
  photos: ['am3', 'am5', 'tc40', 'cat51', 'mak127', 'mak180', 'c8', 'c678', 'c585', 'asiair', 'guide'],
  tripod: 'tc40',
  hourShare: 0.25,   // one hour costs a quarter of the night
  minHours: 2,
};
