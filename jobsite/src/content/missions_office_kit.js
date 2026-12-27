// Short forms for writing conversations and choices, so the stories read like scripts.
// talk(id, { a: ['What they say', ['Player line', 'next node', { best, fx, learn }], ...], b: ['Last word'] }) -> [id, dialogue]
export const talk = (id, nodes) => [id, { start: Object.keys(nodes)[0], nodes: Object.fromEntries(Object.entries(nodes).map(([k, [say, ...options]]) => [k, { say, options: options.map(([t, to, extra]) => ({ t, to, ...extra })) }])) }];
// opt('What you do', 'What happens then', { cost: 1 }, best)
export const opt = (t, say, fx = {}, best) => ({ t, say, fx, ...(best ? { best: true } : {}) });
export const OFFICE = { type: 'goto', at: [82, .45, 52], r: 4.5, hint: 'White trailers, a few steps from the pedestrian gate. Stay on the marked walkway.' };
