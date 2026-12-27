// Conversations with the Kestrel Vale team, the owner, the designers and the authorities.
//
// How a person is written (see PEOPLE below):
//   intro   the first meeting          hi      greetings on later visits        react   once each, when something happened in the game
//   ask     what the player can ask about: today, role, job, wish, story. "role" answers differently for each player role.
//   bye     [what the player says, what the person calls after them]
// A node is ["what they say", option, option...]. An option is ["what you say", next, { best, learn, team: 1, safety: -1 ... }].
//   next is a reply ("text"), a deeper node ([...]) or a link (">key"). A node without options shows the questions that are still open.
//   Any node, and any line, may be a function of the context c: see context().
//
// Dialogue ids: '<npc id>' picks the right start by itself, '<npc id>-intro' and '<npc id>-day' force one. If the zone gave the person a
// conversation about the spot they stand on, it stays available as one more question.

const KPI = ['safety', 'quality', 'schedule', 'cost', 'team'];
const TOPICS = ['today', 'site', 'role', 'job', 'wish', 'story'];
const ASK = { role: 'What do you need from me?', site: 'What are you looking at here?', today: 'What is on your mind today?', job: 'What do you actually do here?', wish: 'What do you wish we did differently?', story: 'What was your worst day on a job?' };

// What a line may know about the game: c.role, c.day, c.pour ('before' | 'day' | 'after' pour 14), c.did('app:task') best score, c.found(id), c.count(prefix), c.kpi(key), c.ca
export function context(sim) {
  const S = sim.state, day = sim.time.day, log = S.get('apps.leads.did') || {}, found = S.get('found') || {};
  return {
    sim, day, role: S.get('role'), ca: S.get('settings.region') !== 'us', morning: sim.time.minutes < 12 * 60,
    pour: day < 3 ? 'before' : day === 3 ? 'day' : 'after',
    did: (key, min = 0) => log[key] != null && log[key] >= min, found: (id) => !!found[id], count: (prefix) => Object.keys(found).filter((k) => k.startsWith(prefix)).length, kpi: (k) => S.get('kpi.' + k) ?? 70,
  };
}

// One person's text -> the { start, nodes } object npc.js plays. Built fresh for every conversation, so it always fits the moment.
export function compile(id, def, c, n, which) {
  const S = c.sim.state, key = 'apps.leads.' + id, mem = S.get(key) || {}, nodes = {}, asked = new Set(), known = (ids) => [].concat(ids || []).filter((t) => c.sim.knowledge.topics.has(t));
  const remember = (path, v = 1) => S.set(`${key}.${path}`, v), text = (v) => (typeof v === 'function' ? v(c) : v);
  const site = n?.siteTalk && c.sim.npc.dialogues.get(n.siteTalk), topics = TOPICS.filter((k) => (k === 'site' ? site?.nodes : k === 'role' ? def.role : def[k])), roleKey = def.role?.[c.role] ? c.role : 'any';
  const menu = () => [
    ...topics.filter((k) => !asked.has(k)).sort((a, b) => (mem.asked?.[a] ? 1 : 0) - (mem.asked?.[b] ? 1 : 0)).slice(0, 4).map((k) => ({ t: def.ask?.[k] || ASK[k], to: k === 'role' ? 'role:' + roleKey : k === 'site' ? 'site:' + site.start : k })),
    { t: def.bye[0], to: 'end', bye: true },
  ];
  const add = (k, node, extra) => {
    if (typeof node === 'function') node = node(c); const [say, ...opts] = node, out = nodes[k] = { say: text(say), ...extra };
    if (opts.length) out.options = opts.map((o, i) => option(`${k}.${i + 1}`, ...o)); else Object.defineProperty(out, 'options', { enumerable: true, get: menu });
  };
  const option = (tag, t, next, x = {}) => {
    const o = { t, to: tag }; if (typeof next === 'string' && next[0] === '>') o.to = next.slice(1); else add(tag, Array.isArray(next) || typeof next === 'function' ? next : [next]);
    if (x.best) o.best = true; if (x.learn && known(x.learn).length) o.learn = known(x.learn);
    const fx = Object.fromEntries(KPI.filter((q) => x[q]).map((q) => [q, x[q]])), slot = tag.replace(/\./g, '_'); // a reply counts once, however often it is given
    if (Object.keys(fx).length && !mem.fx?.[slot]) { o.fx = fx; o.do = () => { remember('fx.' + slot); o.fx = null; }; } return o;
  };
  const topic = (k, node, name = k) => add(name, node, { learn: known(def.learn?.[k]), do: () => { asked.add(k); remember('asked.' + k); } });

  add('i', def.intro, { do: () => remember('met') });
  for (const k of ['today', 'job', 'wish', 'story']) if (def[k]) topic(k, def[k]);
  for (const r in def.role || {}) topic('role', def.role[r], 'role:' + r);
  if (site?.nodes) for (const k in site.nodes) { const s = site.nodes[k], to = (t) => (!t || t === 'end' ? 'more' : 'site:' + t); if (k !== 'end') nodes['site:' + k] = { ...s, options: (s.options || []).map((o) => ({ ...o, to: to(o.to) })), do: () => asked.add('site') }; }
  add('more', [def.more || 'Anything else?']);
  const seen = mem.seen || {}, news = (def.react || []).findIndex((r, i) => !seen[i] && r.when(c)); if (news >= 0) add('news', def.react[news].say, { do: () => remember('seen.' + news) });
  const lines = def.hi.map(text).filter(Boolean); add('hub', [lines[((mem.talks || 0) + c.day) % lines.length]]); nodes.hub.do = () => remember('talks', (mem.talks || 0) + 1);
  const met = mem.met || S.get('talked')?.[id], day = news >= 0 ? 'news' : 'hub'; return { start: which === 'intro' ? 'i' : which === 'day' || met ? day : 'i', nodes };
}

export const PEOPLE = {};
const P = (id, def) => { PEOPLE[id] = def; };

/* ---------------------------------------------------------------- Kestrel Vale ---------------------------------------------------------------- */

P('pm-dana', {
  intro: ["You must be the new one. Dana Whitlock, project manager. A hundred and eighty-six million dollars, thirty-one subcontractors, one hospital. What have they told you about me?",
    ["That you want the numbers first.", "They told you right. I don't love numbers. But a number can be checked and a feeling can't. When you bring me a problem, bring days, dollars and one suggestion.", { best: 1, team: 1 }],
    ["Nothing yet. What should I know?", "Come early. A problem I hear about on Tuesday costs a phone call. The same problem on Friday costs a letter from a lawyer."],
    ["That I should stay out of your way.", "Please don't. People who stay out of my way are the reason I hear things from the owner first.", { team: -1 }]],
  hi: [(c) => (c.morning ? "Good morning. Numbers first, then the story. What have you got?" : "Still standing? Good. What have you got?"), "I have seven minutes before the next call. They're yours.", "Close the door behind you if it's about money."],
  more: "Go on. I'm listening.",
  bye: ["Thanks, Dana.", "Bad news early, please."],
  learn: { today: ['contract-delay-notice', 'process-meeting-oac'], job: ['cost-forecast', 'role-project-manager'], wish: ['cost-change-pricing'] },
  ask: { today: 'What is keeping you up this week?', job: 'What does a project manager do all day?', wish: 'What do you wish people told you sooner?', story: 'Which job taught you the most?' },
  today: ["Eleven days. That's how far we are behind the contract date, and every calendar day past 17 December next year can cost us twenty-five thousand. Ruth may ask you before she asks me. What do you say?",
    ["The number, the reason, and what we are doing.", "In that order, in one breath. She can forgive eleven days. She won't forgive finding out by herself.", { best: 1, team: 2 }],
    ["That she should talk to you about it.", "For money, yes. But if she asks whether we're late and you send her down the hall, she hears two things: yes, and that we're hiding it. Say the number, then call me."],
    ["That we will make it up on the finishes.", "Every job in history was going to make it up on the finishes. Don't promise days that nobody has found yet.", { team: -1 }]],
  job: ["I keep three piles level: what we promised, what it costs and who is upset. Contracts, changes, the forecast, the owner. Ray builds the building. I make sure we still have a company afterwards.",
    ["What goes into the forecast?", "What's spent, what's committed, and what's still coming. The third part is where people fool themselves. We started with 5.2 million in contingency. There's 2.9 left, and no roof on yet.", { learn: 'cost-forecast' }],
    ["Who decides, you or Ray?", "Ray decides how, and in what order. I decide what we agree to and what we pay. When it's both, we close the door for ten minutes and come out with one answer."]],
  wish: ["Small yeses. A trade asks, can we just shift this wall a bit, somebody says sure, and in March I get a bill with that somebody's name on it.",
    ["What should I say instead?", "Say: I hear you, I'll check, you'll have an answer by four. Write it down and come and see me. It's two hours slower and a great deal cheaper.", { best: 1, learn: 'cost-change-pricing' }],
    ["Even for the small things?", "The small ones are the worst. Nobody prices them, nobody remembers them, and thirty of them cost as much as a kitchen."]],
  story: ["A school, week forty. A pipe burst overnight, and I spent three days finding out whose fault it was before I called the client. I even got it right.",
    ["What did the client say?", "She'd seen the water through the window. She didn't want to know whose fault it was, she wanted to know where to put four hundred children on Monday. Now I call first."],
    ["At least your file was in order.", "The file was perfect. She never hired us again. I'd swap that file for one phone call."]],
  role: {
    'project-manager': ["You're my second signature, so let's split it. You take the change log: 1.9 million still pending. Where do you start?",
      ["With the oldest ones.", "Good. Oldest first, then biggest. The foreperson who remembers why we did the work is on another job by spring.", { best: 1, cost: 1, learn: 'cost-change-pricing' }],
      ["With CO-041, it is the biggest.", "Tempting. But that one is waiting for the owner. You'd be polishing it while thirty small ones go stale. Second, please."],
      ["Bundle them and settle all at once.", "One day, maybe. Bundle them now and the good ones pay for the weak ones."]],
    'project-coordinator': ["You and Jun are the memory of this job. In two years, if there's a dispute, people will have forgotten everything. Your log won't. So what belongs in it?",
      ["Dates, names, and who had to answer.", "Exactly that. Dull and complete. The most expensive argument I ever won was won by a dull log.", { best: 1, team: 1 }],
      ["Everything, just in case.", "Then nobody finds anything. Write what was asked, what was answered, who and when. Opinions you can keep for lunch."]],
    superintendent: ["Then I'll ask you nicely what I ask Ray. Tell me about extra work before it happens. Ray tells me afterwards, with a smile.",
      ["Same day, in writing, with a photo.", "I could frame that. Same day is enough. I can defend a number that I heard about on the day.", { best: 1, team: 1, cost: 1 }],
      ["If it keeps a crew moving, I will say yes.", "I know, and out there it feels right. Say yes to the crew, fine. But then call me before lunch, so we aren't giving it away."]],
    scheduler: ["Grace makes the dates and I make the promises. If a date moves that the owner has seen, I hear it before the owner does. Can we agree on that?",
      ["Before anybody else, with the reason.", "Good. A date without a reason only makes people louder.", { best: 1, team: 1 }],
      ["It is all in the update every month.", "And I'll read it, in the meeting, next to Ruth, for the first time? No thank you. Call me.", { team: -1 }]],
    any: ["One habit. Every evening, three lines: what changed today, who was told, is it in writing. It has saved me twice.",
      ["Three lines every day. I can do that.", "Most people manage four days. Surprise me.", { best: 1, team: 1 }],
      ["Is that not what the daily log is for?", "The log says what happened. I want what changed. It's not the same, and nobody notices until they need it.", { learn: 'doc-notice-email' }]],
  },
  react: [
    { when: (c) => c.did('meetings:oac', 60), say: ["Ruth called. You gave her the number before she had to dig for it. We still owe her eleven days, but now she thinks we can count."] },
    { when: (c) => c.did('finance:price-co41', 60), say: ["I read your price for CO-041, including what falls between the trades. Nice work. And still: no signed directive, no work. Not even layout. Not even just looking."] },
    { when: (c) => c.kpi('cost') < 55, say: ["Sit down a second. Cost is drifting, a little at a time, and it's mostly yeses that nobody priced. Before you agree to anything today, call me."] },
  ],
});

P('super-ray', {
  intro: ["Boots, hat, glasses. Good, you're dressed for it. Ray Delacroix. I've got two hundred and fourteen people in here and one question. Know what it is?",
    ["Who is next, and what are they waiting for?", "Huh. Somebody's been talking about me. Good. Ask it in every room you walk into, and don't take \"nothing\" for an answer.", { best: 1, team: 2 }],
    ["Is everybody safe?", "That's Ife's question, and she's right to ask it first. Mine's next: who comes after this crew, and what are they waiting for? Learn that one and you can run anything.", { team: 1 }],
    ["When will we be done?", "Everybody asks that. Wrong end of it. A building gets finished one room at a time by whoever isn't waiting. So ask who's waiting."]],
  hi: ["If it's good news, tell me later. If it's bad, tell me now.", "You're still here. That's something. What do you need?", (c) => (c.morning ? "Walk's half done and I've only sworn twice. What is it?" : "Afternoon. Tell me something's finished. Anything.")],
  more: "What else? I'm wearing out the floor here.",
  bye: ["Thanks, Ray.", "Watch your head. Everything up here is harder than it."],
  learn: { today: ['trade-crane-rigging', 'process-meeting-coordination'], job: ['role-superintendent'], story: ['trade-formwork'] },
  ask: { today: 'What worries you today?', job: 'What does a superintendent do all day?', wish: 'What should the office do better?', story: 'What is the dumbest thing you ever did?' },
  today: [(c) => (c.pour === 'before' ? "Pour fourteen. Thursday, five in the morning, two hundred and ten cubes. One crane, and four trades want it the afternoon before. Luis has his last panels, Ana has anchors on a truck. Who gets the hook?" : "Fourteen's in, so everybody thinks the hard part is over. Crane's booked solid again tomorrow. Luis wants it for the next deck, Ana has anchors on a truck. Who gets the hook?"),
    ["Luis. The deck drives everything above it.", "Right. That's the one with a clock on it. But call Ana before noon. A no at ten o'clock is a plan. A no at three is an insult.", { best: 1, team: 2, learn: 'trade-crane-rigging' }],
    ["Two hours each. That is fair.", "Fair, sure. Luis needs three and a half. So now you've got half a deck and half a truck. The hook isn't a cake."],
    ["Whoever booked it first.", "On a normal day, yes. This week the top of the building hangs on it. The booking tells you who asked. The sequence tells you who matters."]],
  job: ["I walk. Twice a day, same route, so I notice what changed. The rest of the time I clear the road, so nobody stands around. A crew that waits a morning finds another job for the week.",
    ["What do you look at first?", "The floor. Cords, water, offcuts. Clean floor, thinking foreperson. A messy one shows me where next Tuesday's trouble is."],
    ["How do you get them to listen?", "I don't ask for anything I haven't cleared the road for. Do that for a year and people start to believe your dates."]],
  wish: ["Come and look. Somebody spends a day on an email with four attachments, about a wall that's been framed since Monday. It's a hundred and something steps from the gate. I counted them once.",
    ["I will come up before I write.", "Do that. Bring a tape, not a laptop.", { best: 1, team: 1 }],
    ["Can you just send me photos?", "A photo shows you what I pointed at. You want to see what I didn't."]],
  story: ["Second year as a carpenter. I stripped a deck a day early, because the crew was standing there and I wanted to look fast. Nobody got hurt. That's luck, not skill.",
    ["What did the slab do?", "Sagged about a thumb and stayed there. They ground the floor and shimmed every door on it. Three decades later I still look at the reshores before I drink my coffee.", { learn: 'trade-formwork' }],
    ["Why does everybody want to look fast?", "Because slow is easy to see and wrong isn't. You'll feel it too, probably this week. When you do, come and find me.", { team: 1 }]],
  role: {
    superintendent: ["Then you take the interiors and the hoist, and I take the structure. We can fight all we like in the trailer. Out here the trades get one answer. Ana has a yes from me and you'd say no. What do you do?",
      ["Call you before I answer her.", "That's the whole job, right there. Two minutes on the phone, one answer.", { best: 1, team: 2 }],
      ["Say no. I know my own floors.", "Then she comes to me, I overrule you or I don't, and either way she's learned to shop around. Call first."],
      ["Let your yes stand and fix it later.", "Now it's wrong and we both know it. Don't protect my yes. Phone me and tell me why it's dumb."]],
    'project-coordinator': ["Paper people. I like paper people when the paper gets here before the crew does. When do you tell me that a submittal is stuck?",
      ["The day it gets stuck.", "Even if it's embarrassing? Good. On day one I've got options. I know who to phone.", { best: 1, team: 1, schedule: 1 }],
      ["When I have tried everything on my side.", "So, in three weeks, with six framers standing around. No. Day one. I won't bite, I'm too busy."],
      ["It is all on the log.", "I don't read logs. I walk. Say it to my face, it's quicker for both of us."]],
    'field-coordinator': ["You're my eyes where I'm not. I don't need to hear what's fine. What do you do when two crews are both told to be in the same room on Monday?",
      ["Find out what each needs to finish, today.", "Today. Not Monday at seven with twelve people watching. You'll do.", { best: 1, team: 1, schedule: 1 }],
      ["Let the two forepeople sort it out.", "They will. The louder one wins, and he's not always the one we need. Get them both in the room and ask what each one is waiting for."]],
    hse: ["Ife's side. Good. You can stop any work in here, you don't need me for that. I ask one favour.",
      ["Which one?", "When you stop it, stay. Help them find the way to start again. A stop without a plan just moves the problem to somewhere you can't see it.", { best: 1, team: 1, safety: 1 }],
      ["Safety does not do favours.", "Easy. I'm on your side. I've carried a stretcher down one of these stairs. I only ask that you help them restart."]],
    'project-manager': ["Then you hold the money. I need one thing from you: when I ask for a second crew, don't say no before you've asked what the days are worth.",
      ["Days against dollars. Show me both.", "Now we're talking. Grace has the days, you've got the dollars, and I've got the crew's phone number.", { best: 1, team: 1 }],
      ["Overtime is never in the budget.", "Neither is twenty-five thousand a day. Ask me what it buys, then say no."]],
    any: ["Nothing fancy. Write down what you see, tell somebody the same day, and never say \"soon\" to a trade. Soon isn't a day.",
      ["What do I say when I do not know?", "Say you don't know, and say when you will. Then show up at that time, even with nothing. That's most of the job.", { best: 1, team: 1 }],
      ["Soon is a perfectly good word.", "Soon cost me a flooring crew for nine days once. They heard Monday. I meant sometime."]],
  },
  react: [
    { when: (c) => c.did('field:pour-plan', 75), say: ["Luis showed me your pour plan. Backup pump, tickets, the lot. I've got nothing to complain about, and that ruins my morning."] },
    { when: (c) => c.did('meetings:coordination', 65), say: ["Four trades, one corridor, and nobody threw a hat. Decent."] },
    { when: (c) => c.found('l4-stair-blocked'), say: ["You wrote up that stair door on four. It's clear now. I'd walked past it twice this morning, thinking about something else. That's how it happens to people like me."] },
    { when: (c) => c.kpi('schedule') < 55, say: ["We're bleeding days and I can't see where. It's never one big thing. Keep your ears open today and tell me who's waiting."] },
  ],
});

P('asuper-noor', {
  intro: ["Noor, assistant super, interiors. Talk while I stick these up. Yellow is a task. Pink is a thing that stops a task. Which ones do I care about?",
    ["The pink ones.", "The pink ones! Nineteen today, it was twenty-two yesterday. My whole job is turning pink into nothing.", { best: 1, team: 1 }],
    ["The yellow ones. That is the work.", "Everybody says that. But the crews know how to do yellow. Nobody can do yellow with a pink sitting on top of it."],
    ["Is there no app for that?", "There are six. But nobody ever walked up to an app, peeled something off and shouted \"done, what's next?\" The wall is for people. I type it in at night."]],
  hi: ["Quick, quick, I've got a scissor lift for twenty minutes.", "You again. Good. What did you bring me, a yellow or a pink?", (c) => (c.morning ? "Morning! I've been here since half past five. Don't ask." : "It's afternoon already? It can't be afternoon already.")],
  more: "Next one. I can stick and listen.",
  bye: ["Thanks, Noor. Back to your wall.", "Tell me when it's done. Really done!"],
  learn: { today: ['trade-ceilings', 'process-meeting-coordination'], job: ['process-pull-planning', 'process-meeting-coordination'] },
  ask: { today: 'What is stuck today?', job: 'How do you plan a floor like this?', wish: 'What makes your life easier?', story: 'Has your own planning ever gone wrong?' },
  today: ["OR 4. The owner may turn it into a hybrid room, so nobody touches it. But the ceiling crew goes one, two, three, four, and they reach four on Monday. What would you do?",
    ["Jump to OR 5 and keep the crew moving.", "Same plan. It only works if OR 5 is truly ready, so I'm walking it today with their list. Skipping a room is easy. Landing in the next one is the hard bit.", { best: 1, team: 1, schedule: 1 }],
    ["Do OR 4 anyway and open it later if needed.", "And rip out a clean ceiling next to five clean rooms? No. Dana would send me the bill personally.", { team: -1 }],
    ["Send the crew home until we know.", "They'd be on another job by Wednesday, and they'd come back when it suits them. Never send a good crew home while there's a room."]],
  job: ["Backwards. OR 1 has to be certified. What comes right before that? Cleaning. Before that, air balance, before that, ceilings. You keep asking until you land on today. Then you find out that today was last week.",
    ["What if somebody breaks a promise?", "I write down why. No blame, just the reason. After a month you see it. Ours is material: it's on site, but it's on the wrong floor.", { learn: 'process-pull-planning' }],
    ["Who makes the promises?", "The foreperson who does the work. If I promise for them, it's a wish with a date on it.", { best: 1 }]],
  wish: ["Tell me what's missing, not only what's planned. \"Boom plates Tuesday\" is nice. \"Boom plates Tuesday, if the weld inspector comes Monday\" is useful.",
    ["So I ask what has to be true first.", "Yes! I want that on the wall. In pen.", { best: 1, team: 1 }],
    ["Is that not the trade's job?", "They know their own part. They don't know that the same inspector is booked on the steel wing on Monday. You do."]],
  story: ["My first floor as a super, a dental clinic. Perfect plan. Colours and everything. I'd just never asked the painter.",
    ["What did the painter say?", "That there was one of him. I'd drawn six rooms on the same day. It took him nine days, and he was completely right."],
    ["Colours and everything?", "Laminated. It's still in my desk, for days when I feel clever."]],
  role: {
    superintendent: ["Good, then you can use your big voice. The hoist. Everybody wants it at seven, and my ceiling tiles sit downstairs until ten. Can you fix that?",
      ["Book it by the half hour, material before six thirty.", "Before the crews arrive! Yes. Manu will grumble, and then he'll love it.", { best: 1, team: 1, schedule: 1, learn: 'trade-hoist' }],
      ["I will tell people to share it better.", "They do share it. They share it all at seven."]],
    'field-coordinator': ["I've got three pinks with your name on: a sleeve, a door swing and a duct nobody measured. Which one today?",
      ["Which one is holding up a crew?", "The sleeve. See, that was the only question. The other two just look more exciting.", { best: 1, team: 1 }],
      ["The door swing. That one is quick.", "Quick is nice, but nobody's waiting for it. There are three people standing around the sleeve."],
      ["I can do all three by tonight.", "Nobody can. Pick one and finish it. One gone is better than three half gone."]],
    scheduler: ["Grace's bar says ceilings, Level 2, one line. My wall says thirty-one little things. Both are true. How do you keep them talking?",
      ["I read your wall on Fridays and move the dates.", "Perfect. The wall says where we are, the schedule says where we have to be. The gap is the interesting part.", { best: 1, schedule: 1 }],
      ["Could your wall follow the schedule instead?", "Then the wall is very tidy and nobody can work from it. It only goes one way: people first, bars second."]],
    qaqc: ["Come early. If you find something in the first room, I change six rooms. If you find it in the sixth, I change my phone number.",
      ["Call me when the first one is ready.", "OR 1, tomorrow, before it gets busy. Bring your flashlight.", { best: 1, quality: 1, learn: 'process-mockup' }],
      ["I normally check when it is all done.", "By then it's all wrong in the same way. First room, please."]],
    any: ["Tell me when something's done. Really done: clean, checked, the next crew could start. Not \"basically done\".",
      ["What is the difference?", "About two days. \"Basically done\" has a cord in it, a hole, and somebody's lunch.", { best: 1 }],
      ["Basically done is good enough to plan with.", "It's good enough to disappoint people with. The next crew shows up and there's still a lift parked in the room."]],
  },
  react: [
    { when: (c) => c.found('l2-closed-early'), say: ["You found the wall that got boarded before anybody looked inside. I was angry for four minutes, then I put a pink on it. It comes open tomorrow, and the inspection goes on the wall before the board."] },
    { when: (c) => c.found('l2-dust-no-containment'), say: ["The cutting with no tent, that was you who called it? Thank you. We're past the point where dust is just dust. There are filters in those ceilings."] },
    { when: (c) => c.did('field:lookahead', 70) || c.did('pullplan:plan', 70), say: ["I looked at your plan. Reasons next to the misses, names next to the promises. Marry me. No, wait, I have no time. Good plan, though."] },
  ],
});

P('fc-mateo', {
  intro: ["Hey, Mateo, field coordinator! Hold the end of this tape a second? Thanks. The room's ten millimetres narrower than the drawing. Do we care?",
    ["Depends on what goes in there.", "Yes! That's it. For a storage room, no. Here there's a headwall that comes finished from a shop, and it doesn't shrink. So I check before they fix the track, not after.", { best: 1, team: 2, learn: 'trade-survey' }],
    ["Ten millimetres is nothing.", "In a storage room, sure. Here a factory-made headwall goes in. Ten here, ten at the next wall, and the last bed doesn't fit."],
    ["It has to match the drawing exactly.", "If I chased every millimetre I'd still be on Level 1. The trick is knowing which ones hurt. This one hurts: the headwall comes finished from a shop."]],
  hi: ["Hey! Perfect timing, I need somebody taller. Or shorter. What's up?", "One sec, I'm writing this number on my hand. Okay, go.", "I've done fourteen thousand steps and it isn't even lunch. What do you need?"],
  more: "Sure, what else?",
  bye: ["Good luck, Mateo.", "If you see my other tape, it's the yellow one!"],
  learn: { today: ['trade-drywall', 'process-inspections'], job: ['doc-sleeve-drawing', 'role-field-coordinator'], story: ['process-document-control'] },
  ask: { today: 'What went wrong today?', job: 'What does a field coordinator do?', wish: 'How do you get your point across?', story: 'What was your most expensive mistake?' },
  today: ["Tasha's crew closed the south rooms on Level 3 before Carl had looked inside the walls. They were fast, and nobody told them no. Now he wants to see what's behind. What would you do?",
    ["Open it where he points, then fix the sequence.", "That's what Lena says. Two openings, one lousy afternoon. And from now on the tag is on the wall before the board is.", { best: 1, quality: 1, team: 1 }],
    ["Show him photos from before it was closed.", "We've got eleven photos for forty walls. If we had all of them he might even say yes. That's on me. From today I shoot every bay.", { team: 1 }],
    ["Keep going. He might not notice.", "Carl? He once noticed a missing screw from a moving hoist. And if he finds it himself, he opens all of them.", { team: -1, quality: -1 }]],
  job: ["I'm the guy between the drawing and the floor. Layout, sleeves, who works where. When a foreperson asks \"what do I build?\", the answer should be in my pocket. Usually there's a tape in there.",
    ["What is a lift drawing?", "One sheet for one piece of work, say, one pour. Every trade's sleeves, embeds and edges on it. One paper instead of six, and nobody can say \"that was on the electrical drawing\".", { learn: 'doc-sleeve-drawing', best: 1 }],
    ["What is in your pocket right now?", "Tape, crayon, three screws, half a granola bar and the sleeve drawing for pour fourteen. I'd save the drawing first. Then the granola bar."]],
  wish: ["Write less, draw more. I got four paragraphs about a door once and nobody understood them. A photo, two arrows and one dimension, and the crew started in ten minutes.",
    ["Photo, arrows, one dimension. Got it.", "And the grid line. Always the grid line. Otherwise it's just a nice picture of a wall.", { best: 1, team: 1 }],
    ["But it should still be in writing.", "Sure, for the log. Two sentences. I mean the thing the crew holds in their hands."]],
  story: ["I was a student here on another job. I gave a crew revision C of a drawing. D had come out the evening before. They cored six holes.",
    ["All six in the wrong place?", "Forty centimetres off, all six, very neat. The foreman didn't shout. He gave me one of the cores. It's my doorstop now.", { learn: 'process-document-control' }],
    ["Whose fault was that, really?", "The office sent D at seven at night, sure. But I put the paper in his hand. So now I check the revision before I open my mouth.", { best: 1 }]],
  role: {
    'field-coordinator': ["Two of us, finally! I'll take three and four, you take five and six? One rule from me: we never say \"I think\" to a crew. What do you say when you're not sure?",
      ["Give me ten minutes, I will check.", "Exactly. And then really ten minutes. They'll wait ten minutes for you all day long, but only once for an hour.", { best: 1, team: 2 }],
      ["I tell them what makes sense to me.", "I did that for a month. It makes sense, they build it, and it's wrong, with my name on it."]],
    vdc: ["The model! Can you print me sections at eye level? When I hold a floor plan up to a ceiling, everybody turns it a different way.",
      ["A section every bay, with heights from the floor.", "From the floor, yes! Not from the sea. You'd be surprised.", { best: 1, team: 1, learn: 'process-mep-coordination' }],
      ["You can open the model on your tablet.", "I can. With one hand on a ladder, gloves on, and forty layers. Print me a section. Please."]],
    superintendent: ["If you tell me what's happening next week, I can measure it this week. If you tell me on Monday morning, I'm measuring next to a crew that's waiting.",
      ["You get the look-ahead every Thursday.", "Thursday's great. Then Friday's for finding out what's wrong with it.", { best: 1, schedule: 1 }],
      ["Just stay close to the crews and react.", "I can do that. I've been doing that. It's why I've got fourteen thousand steps and half a granola bar."]],
    any: ["If you walk past something weird, stop and measure it. Don't just tell me \"it looks off\". Off by how much, from which grid line?",
      ["I need my own tape, then.", "Take this one. I've got four. I had six.", { best: 1, team: 1 }],
      ["I would rather leave measuring to you.", "Okay, but I've got one pair of legs and seven floors. A photo with your boot next to it already helps."]],
  },
  react: [
    { when: (c) => c.did('field:layout-check', 70), say: ["You did the string check on the layout? And it closed? I bought a coffee for a total stranger once because his strings closed. Yours is in the trailer."] },
    { when: (c) => c.did('field:daily-log', 60), say: ["I read your daily log. Crews, weather, what stopped us, times. Mine from last week says \"busy day, windy\". Dana was very polite about it."] },
    { when: (c) => c.found('l3-door-offset'), say: ["You caught the door that's off the line on three. I stood next to that one yesterday, on the phone. Now I look at a wall first and answer the phone second."] },
  ],
});

P('pc-jun', {
  intro: ["Hello. Jun Park, project coordinator. Before anything else: are you on the distribution list for drawings?",
    ["Not yet. Please add me.", "Done. You'll get about forty sheets a week. Read what's inside the clouds first. And delete the old version from your tablet, please. Really delete it.", { best: 1, team: 1 }],
    ["I usually ask somebody for the latest one.", "Everybody does. Then there are two latest ones. That's how the duct on Level 4 ended up ninety millimetres low.", { learn: 'process-document-control' }],
    ["What is a cloud?", "The bubbly line around whatever changed on a drawing. It's the only cute thing in my job. If you only have a minute, read what's inside it."]],
  hi: ["Hello. One moment, I'm in the middle of a number. Yes?", (c) => (c.did('rfi:chase') ? "Hello. The log has one line less today. I'm trying not to smile." : "Hello. Fourteen questions out, eleven waiting for them, three waiting for us. How can I help?"), "Hello. If it's about a drawing, tell me the revision first."],
  more: "Yes, please. What else?",
  bye: ["Thank you, Jun.", "Revision first, then the question!"],
  learn: { today: ['process-rfi'], job: ['process-submittals', 'process-rfi', 'role-project-coordinator'], story: ['trade-painting'] },
  ask: { today: 'What is the most urgent item?', job: 'What is the difference between an RFI and a submittal?', wish: 'What do people get wrong about your log?', story: 'Has something ever slipped past you?' },
  today: (c) => (c.did('rfi:chase') ? ["RFI-0412 is answered. Now comes the boring part, and it's the part that counts. Everybody who holds a saw needs the new sheet. Who do you think I forgot last time?",
    ["The people without a mailbox.", "Yes. The crews. The email went to eleven managers. This time I'm walking it up myself, and I'm taking the old sheets out of the gang boxes.", { best: 1, team: 1, learn: 'process-document-control' }],
    ["Nobody. Everyone got the email.", "Everyone who reads email did. Ben's crew has one tablet and it was charging. I'm walking it up this time."]]
    : ["RFI-0412, Level 4. Duct, drain and tray in the same space, open for nine working days. Everybody says the engineer is slow. I read the thread again last night. She asked us something on 30 September.",
      ["And nobody answered her?", "Nobody. She needs the height of the drain at grid 4. I had filed her question as an answer. So she isn't late. We are. Somebody has to go up with a laser.", { best: 1, team: 1 }],
      ["Then let us send her a reminder.", "That was my first idea too. But you can't remind somebody who's waiting for you. We owe her one measurement."],
      ["Can we not build it and see?", "With a saw, above a corridor, with three trades waiting? Then I get to write the RFI about that.", { team: -1 }]]),
  job: ["An RFI asks: what should we build here? A submittal says: this is what we're going to build, is it right? If you mix them up, both take twice as long.",
    ["How do I write a good RFI?", "One question. The sheet, the grid line, what you measured, what you suggest, and the date you need it. If she can answer with \"yes\", you wrote it well.", { best: 1, learn: 'process-rfi' }],
    ["What is the slowest step?", "Us. We keep it for six days, and then we ask the architect to hurry."]],
  wish: ["That \"I sent it\" means \"it is done\". Every line has one person who holds the ball right now. If I can't write a name there, the ball is on the floor.",
    ["So I should always ask who has it now.", "Yes. And the second question is: do they know that they have it?", { best: 1, team: 1 }],
    ["Is the due date not enough?", "A date with no name is only decoration. On that day everybody looks at everybody."]],
  story: ["At my first company I stamped a box of paint. I mean, I stamped the paper for it. I thought the architect would read it. He thought we had.",
    ["Was it the wrong colour?", "The right colour. But it couldn't be washed, and it was a school for five-year-olds. Since then I read every page. Also the boring ones."],
    ["But the architect approved it too.", "He did. And I learned that two stamps can add up to nobody."]],
  role: {
    'project-coordinator': ["We share the log, then. I propose: I take submittals and you take RFIs. One rule for both. What do you do before you send anything to the designers?",
      ["Read it as if I had to build from it.", "Yes. If you can't build from it, they can't answer it. I'm very glad you're here.", { best: 1, team: 2, quality: 1 }],
      ["Check the cover sheet and the page count.", "I did that with the door hardware. 146 pages, all of them there, and eleven wrong. Please, read it."]],
    'project-manager': ["May I ask you something? When a question could cost money, I never know if I should tell the owner now or when I have the price.",
      ["Now. A flag today, a price later.", "So \"possible cost\" on the first day, and a number as soon as we have one. Good. I'll go back through the log for that.", { best: 1, cost: 1, learn: 'doc-notice-email' }],
      ["Wait until you have the price.", "That's what we did with the last one. The price took five weeks, and the owner asked what we'd been doing for five weeks."]],
    'field-coordinator': ["If you send me a question from the floor, please send me four things. Do you know which?",
      ["Location, photo, measurement, and what we suggest.", "I would like to hug you, but I have coffee. That's exactly the four.", { best: 1, team: 1 }],
      ["Mostly just what is wrong.", "Then I have to walk up and ask you the other three. I don't mind. It's just four days later."]],
    any: ["When you hear an answer on the floor, even a good one, send me two lines. A spoken answer is gone when the crew changes.",
      ["Two lines, who said it, same day.", "Thank you. You'd be surprised how much of a hospital exists only in somebody's ear.", { best: 1, team: 1 }],
      ["If the engineer said it, it counts.", "It counts until somebody asks her in March. Then it's her memory against yours."]],
  },
  react: [
    { when: (c) => c.did('rfi:chase', 60), say: ["You got 0412 answered! With a measurement and a drawing. I read it twice. There was nothing to correct. I looked, too."] },
    { when: (c) => c.did('submittals:review-shop', 60), say: ["The door drawings: you found things that were on page one. I'd been on page one. I'm going to stop counting pages now and start reading them."] },
    { when: (c) => c.did('rfi:write-rfi', 70), say: ["Your RFI went out without one correction from me. One question, one sketch, one date. I'm using it as the example for the others, if that's all right."] },
  ],
});

P('hse-ife', {
  intro: ["Hello, hello! Ife. I'm the one with the green hat who smiles and then asks you an annoying question. Ready? What could hurt you, right here, right now?",
    ["Something falling from above.", "Good, you looked up. Most people look at me. Yesterday a wrench came down from Level 5, one step from a person. So: up, down, around, every time you stop walking.", { best: 1, team: 1, safety: 1 }],
    ["Nothing. I am only standing here.", "So was Priyanka, yesterday. Only standing. A wrench from Level 5 landed one step away from her. Look up, look down, look around. Then tell me \"nothing\"."],
    ["You, if I forget my glasses.", "Ha! I like you. But the glasses are the last line, not the first. First we take away the thing that flies."]],
  hi: ["Hello, my friend. Eyes, hands, feet, all still there?", "There you are. What could hurt you here? I'm only half joking.", (c) => (c.kpi('safety') >= 80 ? "I had a boring morning. That's the best thing I can say about a morning." : "Hello. Stand on this side with me, please. Better. What is it?")],
  more: "Ask me. I have time for that, always.",
  bye: ["Thanks, Ife.", "Up, down, around!"],
  learn: { today: ['process-incident-investigation', 'safety-falling-objects'], job: ['role-hse'], wish: ['safety-stop-work'] },
  ask: { today: 'What happened with the wrench?', job: 'What does your day look like?', wish: 'What should everybody here know?', story: 'How did you get into safety?' },
  today: (c) => (c.did('safety:investigate') ? ["The wrench. It was never about one careless hand. No toe board at that edge, no lanyards on that level, and a red zone that somebody moved. What do you fix first?",
    ["The edge. Then nothing can roll off it.", "Yes. Board first, because it works while people are tired. Then the lanyards. Then the talking. Most sites do it the other way round.", { best: 1, safety: 1 }],
    ["Tell the crew to be more careful.", "They were careful. They were careful yesterday too. I can't bolt \"careful\" to a slab."],
    ["A bigger red zone below.", "Good to have, and it's back up. But it only moves the people. The wrench can still fall."]]
    : ["Yesterday a wrench fell from Level 5 and landed one step from Priyanka. Everybody already knows who did it. Funny, because I don't. What would you want to know first?",
      ["Why it was possible at all.", "Yes. A hand slips a hundred times a day. I want to know what was missing, so that this time it fell on somebody's head, almost. Find that and it can't happen to the next one.", { best: 1, safety: 1, team: 1 }],
      ["Whose wrench it was.", "I'll find that out, and it won't tell me much. If I start with \"whose\", everybody forgets what they saw by lunch."],
      ["When the area below can open again.", "When the edge up there is fixed. I know, it's Manu's short cut to the hoist. He's told me. Twice."]]),
  job: ["Half of it is walking and asking. The other half is making the safe way the easy way. If the gate in the guardrail sticks, people climb over it. So I don't preach. I oil the gate.",
    ["How do you stop somebody who is angry?", "Quietly. I say, help me understand how you're doing this. By the time he's explained it to me, he's usually stopped by himself.", { best: 1 }],
    ["Do people avoid you?", "Some, for about an hour. The ones who've been to a funeral never do."]],
  wish: ["That you don't need me. Anybody here can stop work. You see it, you say stop, you stay there. You feel silly for ten seconds. Ten seconds is cheap.",
    ["What if the foreperson outranks me?", "Nobody outranks stop. It's in the orientation, I wrote it myself. Call me, and I'll come and stand next to you.", { best: 1, safety: 1 }],
    ["What if I am wrong?", "Then we lost five minutes and I buy you a coffee. I would love to spend all my money on coffee."],
    ["I would rather call you than stop it myself.", "Call me, yes. But I'm six minutes away and gravity isn't. Stop it first, then call."]],
  story: ["I was a nurse. Emergency ward, nights. They brought in a young roofer with brand new boots. His friends kept saying: he only went up for a minute.",
    ["Is that why you changed jobs?", "Yes. On the ward I always met them afterwards. I wanted to meet people before."],
    ["(Say nothing.)", "Thank you for not saying anything. He lived. He walks with a stick and sends me a card every Christmas. That's why I'm early with my questions.", { best: 1, team: 1 }]],
  role: {
    hse: ["You're with me! Good, I've been one person for seven floors. We don't hand out tickets here. If you see somebody at an edge, not tied off, what do you do first?",
      ["Get them back from the edge, calmly, then talk.", "Calmly, yes. If you shout, he turns round to see who's shouting. At an edge. First the person, then the paper.", { best: 1, safety: 1, team: 1 }],
      ["Take a photo so there is proof.", "Then you have a very good photo of a man about to fall. The person first. You can take the photo when he's standing next to you."],
      ["Shout stop, as loud as I can.", "If something's falling, yes, scream. At an edge he'll turn round and look for you. Walk up where he can see you, and speak low."]],
    superintendent: ["You have something I don't have. When you say it, they do it today. So please walk past nothing. What you walk past, you've just allowed.",
      ["Even when we are late?", "Especially then. They watch what you do on the day you're late. That's the day they learn the real rule.", { best: 1, safety: 1 }],
      ["I leave that side to you.", "Then on every floor where I'm not standing, there's no safety. That's six floors out of seven.", { safety: -1 }]],
    'field-coordinator': ["You see every crew before I do. So ask one thing in the morning, before they start: what's different today?",
      ["That is easy. I can do that.", "It's easy and nobody does it. New crane load, wet deck, new boy on the crew. People get hurt on the different days.", { best: 1, safety: 1 }],
      ["They fill in a card for that.", "They fill in yesterday's card again. I've seen the same spelling mistake for three weeks. Ask them out loud."]],
    any: ["One near miss a week, from you. Not a big one. The cord you nearly fell over counts.",
      ["Even if nothing happened?", "Because nothing happened! It's the only kind of accident I can learn from for free.", { best: 1, safety: 1, team: 1 }],
      ["People will think I am clumsy.", "Let them. I'd rather have ten clumsy people in my book than one brave one in an ambulance."]],
  },
  react: [
    { when: (c) => c.did('safety:investigate', 60), say: ["Your interviews were good. You let them talk. The cause isn't a careless person, it's an edge without a board and a tool without a string. Every tool within two metres of an edge gets tied off now."] },
    { when: (c) => c.kpi('safety') < 60, say: ["I'm worried, and I don't say that often. Too many small things this week. Small things are how a big one introduces itself. Walk one floor with me today? Just looking."] },
    { when: (c) => c.found('l4-midrail') || c.found('l5-ladder') || c.found('l3-stilts-edge'), say: ["You spoke to somebody up there about how they were standing. I heard. He told me himself, a little annoyed, and then he said: fair enough. That's worth more than my posters."] },
  ],
});

P('qc-lena', {
  intro: ["Lena Kowalski, quality. Hold still, you're in my photo. Thank you. Somebody just told me \"the wall is bad\". What would you ask him?",
    ["Which wall, what is wrong, and by how much.", "Room, height, what the drawing says, what's there. With a tape in the picture. You and I will get along.", { best: 1, team: 2 }],
    ["Can you send me a photo?", "Half right. I have nine hundred photos of walls from last year and no idea which walls. A photo needs a room number and a ruler in it.", { team: 1 }],
    ["Who built it?", "That comes third. First where, then how much. If you start with who, you get a discussion. If you start with where, you get a repair."]],
  hi: ["Good that you're here. Look at this and tell me what you see. No, first look.", (c) => (c.count('l1-') > 3 ? "I read your list this morning. With locations. I had to sit down." : "Two hundred photos today and only six with my thumb in them. What do you need?"), "Careful, my tape measure is the thing you're stepping on."],
  more: "I'm listening. I'm also looking at that corner.",
  bye: ["Thank you, Lena.", "Write down where!"],
  learn: { today: ['trade-firestopping', 'process-inspections'], job: ['process-itp', 'role-qaqc'], wish: ['process-mockup'] },
  ask: { today: 'What is your biggest problem right now?', job: 'What does quality control do?', wish: 'How do we get fewer defects?', story: 'What was the most expensive defect you have seen?' },
  today: ["Level 3. Sixty-four holes through rated walls and not one label. Five conduits share a single hole. Sunny says he'll fill it and I can look afterwards. What do I tell him?",
    ["Which tested system is it?", "That's the one. No tested system, no sealant. It can look beautiful and still let a fire through.", { best: 1, quality: 1, learn: 'trade-firestopping' }],
    ["Fine, if you see it before it is covered.", "I'd see nice red sealant. I can't see whether it was ever tested with five pipes touching. The label and the sheet tell me that. My eyes don't."],
    ["The inspector checks those anyway.", "He looks at a few. We look at all of them. If Carl finds one without a label, he'll want twenty opened.", { quality: -1 }]],
  job: ["I look at work before it disappears. Inside walls, above ceilings, under floors. Once it's covered, it's either right or it's expensive. So there are points where the crew stops, we look, we sign, they cover.",
    ["What if you are late for one of those?", "Then I'm the problem, and I say so. A hold point only works if I turn up. I sleep next to that calendar.", { best: 1, learn: 'process-itp' }],
    ["Is blue tape not enough?", "For a scratch in the paint, yes. If it's hidden or it holds something up, it gets a number, a name and a date. Tape falls off."]],
  wish: ["Look at the first one as if it were the only one. The first bathroom, the first headwall, the first label. If the first is right, the other ninety-five are copies. If it's wrong, they're copies too.",
    ["So more checking at the start, less at the end.", "Yes. A list with four hundred items at the end isn't quality. It's four hundred things nobody checked on day one.", { best: 1, quality: 1, learn: 'process-mockup' }],
    ["Who has time for that at the start?", "Nobody. But somehow there's always time to do it again."]],
  story: ["A hotel. First bathroom, the tiles looked perfect. Everybody took photos. Nobody poured a bucket of water on the floor.",
    ["How many bathrooms were there?", "Two hundred and twelve. The water ran to the door. In every single one. I own a bucket now. It's in the trunk of my car."],
    ["Whose job was the bucket?", "Everybody was sure it was somebody's. That's why my checklists have names on them, not companies.", { best: 1 }]],
  role: {
    qaqc: ["Two of us! Then you take the floors where walls are closing, that's where it burns. You find something serious, and the foreperson says: \"We'll fix it, no need to write it up.\" What do you do?",
      ["Write it up, with his fix and a date in it.", "Good. He isn't in trouble. But if it's not written down, then on Level 5 the next crew makes the same thing again.", { best: 1, quality: 1, team: 1 }],
      ["Trust him and check tomorrow.", "Maybe he even does it. And in two years nobody knows what's behind that wall. Write it, and thank him for the quick repair. Both."],
      ["Stop his whole crew until it is fixed.", "For something dangerous, yes. For this you lose a crew's goodwill over one wall. One hold on one item is enough."]],
    'field-coordinator': ["You're there when they close the wall. I'm not. So three pictures of every bay before the board goes on. Which three?",
      ["Whole wall, close-up with a tape, room number.", "Perfect. Then in two years the hospital wants to hang a monitor, opens the photo and finds the backing.", { best: 1, quality: 1 }],
      ["I will just film the whole room.", "And who watches forty films? Three photos, please, with the room number."]],
    superintendent: ["When I call a hold, please don't tell the crew \"just finish this bit\". That bit is always the bit I needed to see.",
      ["A hold is a hold. And you come fast.", "Two hours, or I call you with a time. That's a deal I can keep.", { best: 1, quality: 1, team: 1 }],
      ["Sometimes I need to keep them moving.", "I know. Then give me the other end of the corridor to look at first. But don't close it in front of me."]],
    'project-coordinator': ["The label on the box on site must say the same thing as the paper you stamped. Last month it was a cousin of it. Same maker, different fire rating.",
      ["I send you the approved data sheet per delivery.", "One page, on the first delivery of each product. Then the person with the box can check it.", { best: 1, quality: 1, learn: 'process-submittals' }],
      ["If the supplier is approved it should be fine.", "The supplier was approved. The box wasn't. We found it after they had installed thirty."]],
    any: ["If you see something, give me three things: where, what and how far off. Then I can do something with it before lunch.",
      ["Where, what, how far off. Understood.", "You have no idea how rare that is. Most people give me \"there's something at the back\".", { best: 1, quality: 1 }],
      ["I will put tape on it.", "Tape says \"look here\". It doesn't say why. The next person thinks it's a paint scratch."]],
  },
  react: [
    { when: (c) => c.count('l1-') >= 5, say: ["I went after your list on Level 1. Every one of them was where you said it was. Do you know what I did with the time I saved? I ate lunch. Sitting."] },
    { when: (c) => c.found('l3-board-early'), say: ["You flagged the board that went on before the inspection. Tasha was angry at you for an hour, then she asked me for the tag sheet. That's a good trade."] },
    { when: (c) => c.kpi('quality') < 58, say: ["The rework hours are going up again. It's not one bad crew, I checked. We're starting rooms before the first one is looked at. Can we walk one first room together today?"] },
  ],
});

P('vdc-sam', {
  intro: ["Hey, I'm Sam, I do the model. Want to see something cool and slightly depressing? Level 4, all trades at once. Every red dot is two things in the same place. First thought?",
    ["How many of those are real problems?", "THE question. One duct in the wrong place touches forty pipes, and the software screams forty times. It's one problem wearing forty hats. Sorting that out is half my job.", { best: 1, team: 1, learn: 'process-clash-resolution' }],
    ["That is a disaster.", "That's what everybody says! Relax. One duct in the wrong place touches forty pipes, so you get forty dots. It's really a handful of problems, repeated."],
    ["Can you just send me the list?", "I can, and then you'll have a very long list. Give me one minute in 3D instead, and you'll see it's the same few problems over and over."]],
  hi: ["Hey! Don't touch the mouse, it's holding the building together. What's up?", "Oh good, a human. I've been talking to pipes since six.", "The model never lies. The field does. Me, only before coffee. What do you need?"],
  more: "Yeah, keep going, this is rendering anyway.",
  bye: ["Thanks, Sam.", "If it looks different up there, send me a picture!"],
  learn: { today: ['process-clash-resolution', 'process-prefabrication'], job: ['doc-clash-report', 'role-vdc', 'process-mep-coordination'] },
  ask: { today: 'What are you fighting with today?', job: 'What does a BIM coordinator do?', wish: 'What do you need from the field?', story: 'Did you ever get it completely wrong?' },
  today: (c) => (c.did('bim:signoff') ? ["Level 4 north is signed, by everybody, on one sheet. So now the shops cut metal. And this morning somebody asked if he can \"just shift one little pipe\". What do I say?",
    ["Show it in the model first, then everyone re-signs.", "Yep. It's annoying, it's ten minutes, and it's the only reason the sheet means anything.", { best: 1, team: 1 }],
    ["If it is really little, let him.", "The last little pipe came out right where a cable tray lives. Ten minutes in the model, or a guy with a saw."]]
    : ["Ben. He wants his shop to start cutting duct for Level 4 now, and sign the coordination sheet when he has a minute. He's really nice about it. He's always really nice about it. What do we do?",
      ["No signature, no cutting.", "Yeah. Because if somebody moves one thing on Friday, he owns a truckload of very shiny, very wrong duct.", { best: 1, quality: 1, learn: 'process-clash-resolution' }],
      ["Let him cut the pieces that cannot change.", "Honestly not dumb. But somebody has to say which ones those are, and that's what the sheet is for. If he marks them and we all sign just those, sure.", { team: 1 }],
      ["It is his risk. Let him.", "It's his risk until it doesn't fit. Then there's a letter that says we told him to hurry."]]),
  job: ["I put everybody's drawings into one building on a screen and see who walks into whom. Moving a pipe here is one click. Up there it's a guy on a lift, and another guy holding the lift.",
    ["Who decides which pipe moves?", "Whoever can't move wins. Drains need slope, so they sit still. Big duct goes next. Wires bend. Sorry, Sunny.", { best: 1 }],
    ["And then the field builds the model?", "Mostly. The rest is an old print, or somebody had a better idea at the coffee truck. I can live with both, if they tell me."]],
  wish: ["When it's different from the model, tell me. I won't be mad. Stand at a grid line, take a photo, send it. A surprise doesn't kill us. Somebody keeping quiet about a surprise does.",
    ["Photo, grid line, no drama. Deal.", "You're my favourite person until tomorrow at least.", { best: 1, team: 1, quality: 1 }],
    ["Is that not what as-built drawings are for?", "Those get drawn at the end, from memory, by a very tired person. I'd rather have your photo today."]],
  story: ["First job out of school. I ran a clash test on a whole floor and got zero. Zero! I printed it. I put it on the wall. I may have bought a frame.",
    ["Zero sounds suspicious.", "See, you're smarter than I was. I'd never loaded the sprinklers. Zero clashes with something that isn't there. Now I first check who's missing.", { best: 1 }],
    ["What went wrong?", "I'd forgotten to load the sprinkler model. The fitters found it. With their heads. Now I first check who's missing, and then what's red."]],
  role: {
    vdc: ["Another one! Okay, quick, before I get used to being alone: big coordination meeting tomorrow, six trades, one hour, a couple of hundred red dots. How do you run it?",
      ["Group them, show the worst few, one owner each.", "Yes. Six problems, six names, six dates, and everybody leaves before they start hating us.", { best: 1, team: 1, learn: 'process-meeting-coordination' }],
      ["Go through them one by one so none is missed.", "At a minute each you're done at dinner, and by dot nineteen everybody's reading the news on their phone. Group them first."]],
    'project-coordinator': ["When an RFI answer changes something, I'm always the last to know. I modelled a duct for a week that didn't exist anymore.",
      ["You go on the list for every answer.", "And I'll send you a picture of it in 3D so you can check it says what you think it says.", { best: 1, team: 1, quality: 1 }],
      ["It is in the log, with a date.", "I know, I know. But I look at the model, and Jun looks at the log, and the duct is somewhere in between. Ping me?"]],
    'field-coordinator': ["You've got legs and I've got a screen. Ten heights on Level 4, measured from the floor, and I can tell you in an hour what won't fit.",
      ["Tell me which ten.", "THE right answer. Drain at grid 4, bottom of the main duct in three places, and the tray. I'll send you a sketch with dots.", { best: 1, team: 1, quality: 1 }],
      ["Is the model not accurate?", "It's a very accurate drawing of what we agreed on. Whether they built that, only you can tell me."]],
    scheduler: ["Grace's dates plus my model and you can watch the building grow. It's super pretty. Also, last time we did it, we saw duct hanging in the air two weeks before the slab above it.",
      ["Show it to the crews, not only the owner.", "Right? Everybody uses it for the owner's slides. The foreperson looks at it for ten seconds and says \"I can't be there, that's when the crane is\".", { best: 1, schedule: 1, team: 1 }],
      ["Nice for the monthly report.", "Sure, it does look good there. It's a bit like using a microscope as a paperweight."]],
    any: ["Look up when you walk. If something's hanging where the model says there's nothing, take a photo and send it to me.",
      ["How would I know what the model says?", "There's a tablet on a stand on Level 4. Hold it up and it draws the model over the real thing. It's my favourite toy.", { best: 1, team: 1 }],
      ["The trades should tell you that.", "They should. They also think I'm the guy who takes their ceiling space away. You they still like."]],
  },
  react: [
    { when: (c) => c.did('bim:first-run', 60), say: ["You cut my giant clash list down to something a human can read. The trades saw a short list and stayed polite. I've never seen that. I took a screenshot."] },
    { when: (c) => c.did('bim:corridor-l4', 60), say: ["You solved the corridor on four! In the model it fits, with room for a hand. Now the fun part: getting the building to do the same thing."] },
    { when: (c) => c.found('l4-duct-low'), say: ["You spotted the low duct by looking UP. On a tablet it's one red line, and up there it's thirty metres of steel. I need more people who look up."] },
  ],
});

P('sched-grace', {
  intro: ["Grace Mbeki, scheduler. Small test, don't be nervous. A foreperson tells you a task is ninety percent done. When will it be finished?",
    ["I would ask how many days are left.", "Oh, thank you. Ninety percent can last a month. \"Four days\" is something I can work with, and on day five I can ask again.", { best: 1, team: 2, learn: 'role-scheduler' }],
    ["After one more tenth of the time.", "That's arithmetic. It's very elegant, and it has never once been right. Ask for the days that are left."],
    ["Probably tomorrow.", "You're an optimist. We need those. Just not in my office."]],
  hi: ["Good day. Did it start, did it finish, how many days are left? Sorry, habit. Hello.", (c) => (c.kpi('schedule') >= 75 ? "We gained a day. A real one, I checked it three times. Don't tell anyone, they'll spend it." : "Minus eleven this morning. It was minus eleven yesterday too, so we're consistent."), "If you're about to say \"end of the month\", please go out and come in again."],
  more: "Go ahead. Precisely, please.",
  bye: ["Thank you, Grace.", "Days left, not percent!"],
  learn: { today: ['process-critical-path', 'contract-delay-notice'], job: ['process-critical-path', 'role-scheduler'], story: ['cost-earned-value'] },
  ask: { today: 'What are they asking you to do now?', job: 'What is the critical path today?', wish: 'How should I give you a date?', story: 'Has a schedule of yours ever been ignored?' },
  today: ["Minus eleven, that's the float on our finish. People keep bringing me ways to make it zero. This morning somebody asked me to delete one logic tie. Just one. Nobody would notice. Would you?",
    ["Does that tie describe real work?", "That's the only question. It does: you can't put a roof on a floor that isn't there. Delete it and the paper gets better while the building gets worse.", { best: 1, schedule: 1, team: 1 }],
    ["If it buys us time to catch up, yes.", "It buys us silence. And in February somebody notices the eleven days all at once, with interest.", { team: -1 }],
    ["Could we overlap those two tasks instead?", "Now that's honest work. Half the deck, then the roofer follows. But I draw it like that only if Abe says he can live with it.", { schedule: 1 }]],
  job: ["The longest chain of things that can't wait for each other. Today: pour fourteen, the rest of the structure, the roof, then heat and permanent power, then the tests. If you're not on it, please finish on time anyway.",
    ["What is float?", "The days a task can slip before it hurts somebody else. Everybody thinks it belongs to them. It belongs to whoever uses it first, so I guard it.", { best: 1 }],
    ["Can the path change?", "Every month. The switchgear is five days away from joining it. Watch the thing in second place, that's where the surprises live."]],
  wish: ["With the thing it depends on. \"The nineteenth\" is a number. \"The nineteenth, if the inspection is on the sixteenth\" is a date.",
    ["And when I am not sure?", "Then give me two dates: the one you hope for, and the one you'd bet your lunch on. I use the second one.", { best: 1, schedule: 1 }],
    ["I would round it up to be safe.", "Everybody does. The foreperson adds a week, you add a week, Ray adds two. In the end nobody knows what's real. Give me the true one, and let me hold the reserve."]],
  story: ["A stadium. The opening day was printed on the tickets before there was a schedule. Every month I reported it red. Every month it turned green on its way upstairs.",
    ["What happened on opening day?", "They played. With rented toilets and half a roof. I still have the red version. Nobody ever asked me for it."],
    ["Why did you not go upstairs yourself?", "I was twenty-six, and I thought that a good chart speaks for itself. It doesn't. Today I'd walk up those stairs in my socks.", { best: 1 }]],
  role: {
    scheduler: ["You're mine, then. Good. The October update closes this week. Four forepeople have sent me \"on track\". What do you do with \"on track\"?",
      ["Go and see it, then ask for days left.", "With your own shoes, yes. \"On track\" has two meanings, and one of them is \"please go away\".", { best: 1, schedule: 1, team: 1 }],
      ["Keep the old dates, since nothing changed.", "Then the update says that nothing happened in October. Something always happened in October."],
      ["Enter what they said and note their name.", "Now you have a wrong date with a witness. Go up and look, please."]],
    superintendent: ["You and I need each other, and we'll never admit it. If you change the order of work out there, will you tell me on the same day?",
      ["Same day. A photo of the board is enough?", "A photo is lovely. Then my schedule describes your building and not some other one.", { best: 1, schedule: 1, team: 1 }],
      ["I run it off the wall, not off the bars.", "I know. Every superintendent I've liked did. But when the owner asks why we're late, it's my bars that have to answer."]],
    'project-manager': ["Before you agree to extra work, ask me what it does to the end date. It takes me an hour. Afterwards it takes the lawyers a year.",
      ["You get every change before I price it.", "Then we can ask for the days at the same time as the money. You can't go back for them later. People try.", { best: 1, cost: 1, schedule: 1, learn: 'contract-delay-notice' }],
      ["Only the big ones, surely.", "A small one in the wrong place takes a week. A big one off the path takes nothing. Let me look at all of them."]],
    any: ["Dates that are bad news, on the day they turn bad. I can move work around in October. In December I can only draw a picture of the damage.",
      ["Early, even if I am not certain.", "Especially then. Write \"maybe\" next to it. I'm good with maybe.", { best: 1, schedule: 1 }],
      ["I would want to be sure before I alarm you.", "By the time people are sure, everybody knows it already. I'd like to know it one week before the coffee truck does."]],
  },
  react: [
    { when: (c) => c.did('schedule:update', 70), say: ["I looked at your update. Actual dates, days remaining, no percentages. I made a copy for my wall. Don't let it go to your head."] },
    { when: (c) => c.did('schedule:recover-10', 70), say: ["Your recovery plan. You found the days in the work and not in the logic. Do you know how many people try the other way first? All of them."] },
    { when: (c) => c.pour === 'after', say: ["Pour fourteen has an actual finish date now. I typed it in myself. It's a small pleasure, but it's one that can't be argued with."] },
  ],
});

P('me-coord-viktor', {
  intro: ["Viktor Hale. MEP coordination. Twenty-six years in mechanical, nineteen of them doing this. I'm not grumpy, this is my face. Do you want the short explanation or the true one?",
    ["The true one.", "Everybody wants the space right under the slab. There's a metre twenty of it, and two metres of things to put there. So I decide who loses. Politely. Then I make them sign it.", { best: 1, team: 1 }],
    ["The short one, please.", "Water runs downhill, air is fat, wire bends. That's coordination. The rest is people."],
    ["Is it always this complicated?", "In a hospital, yes. The patient sees a flat white ceiling. Above it hangs a small factory."]],
  hi: ["Hm? Yes. Good. I was somewhere inside a duct. What is it?", "You look awake. How unpleasant. What do you need?", (c) => (c.did('rfi:chase') ? "RFI-0412 is answered. I slept six hours. I feel strange." : "Before you ask: no. No answer yet. What else?")],
  more: "Go on. I have nothing but ceilings to look at.",
  bye: ["Thanks, Viktor.", "Look up. Nobody ever looks up."],
  learn: { today: ['process-mep-coordination', 'trade-plumbing'], job: ['process-clash-resolution', 'trade-hvac'], wish: ['process-access'] },
  ask: { today: 'How would you solve that corridor?', job: 'What goes into a ceiling first?', wish: 'What do young coordinators forget?', story: 'What still keeps you awake?', site: 'What are you measuring up there?' },
  today: (c) => (c.did('rfi:chase') ? ["The corridor. We have the answer: a flatter duct and the tray beside it. On paper. Now three trades each believe that theirs goes in first. Where do you start?",
    ["One sheet with the order of work, signed.", "Correct. Drain is tested, then duct, then sprinkler, then tray. With dates. If it's not on one sheet, there'll be three sheets.", { best: 1, team: 1, schedule: 1 }],
    ["Whoever has the material here goes first.", "That's how we got a tray in front of a drain. The first one there isn't the right one, just the first."]]
    : ["Duct, drain and tray, in the same metre twenty. Priya can make the duct flat. Ben says flat duct is loud and expensive. He's right, and so is she. Where would you start?",
      ["With the drain. It cannot move.", "Good. It has to slope, it's cast iron, it wins. Measure that first, and the others get what's left. One person, one laser, ten minutes.", { best: 1, quality: 1, team: 1 }],
      ["With the tray. Wire bends.", "It does, and it will move. But the tray only gives you a hand's width. You still don't know how low the drain sits."],
      ["Lower the ceiling a little.", "Everybody has that idea once. Then the doors hit it, the lights don't fit and Tomas writes to me. The ceiling is the last thing you touch."]]),
  job: ["What can't bend goes first. Drains, because of the slope. Then the big ducts, because they can't hide. Then sprinkler mains, pipes and medical gas. Tray and wire last. First to arrive isn't first in line.",
    ["Do the trades accept that?", "On the screen, yes. On the lift, the one who's standing there with a drill has other opinions. That's why there's a signed sheet.", { best: 1 }],
    ["Why can a drain not go under the duct?", "It can. But it falls a little with every metre, and at the end of the corridor your ceiling is at your knees."]],
  wish: ["Hands. In twelve years somebody has to reach that valve at two in the morning. Nobody ever draws that person.",
    ["How do you check for that?", "Go to every valve, damper and box. In your head, put your arm there, with a wrench in it. Then ask where the ladder stands. Half the time it stands on a patient.", { best: 1, quality: 1 }],
    ["Surely the maintenance team finds a way.", "They do. With a saw, through a finished ceiling, over somebody's bed."]],
  story: ["An airport, years ago. Beautiful work. Sixty-one fire dampers, and every access door faced up. Toward the slab. To open them you'd have to be a cat.",
    ["Who signed that drawing?", "I did. I'd checked every clash. I never asked who would open them. We turned all sixty-one round, at night, and I held the ladder for most of them.", { best: 1 }],
    ["What did it cost?", "Eleven nights. And I still see a small steel door when I close my eyes."]],
  role: {
    vdc: ["The software finds what touches. I need you to find what almost touches. Insulation, hangers, a flange, a hand. What gap do you check with?",
      ["Not zero. Insulation plus room to work.", "Fifty millimetres, and more at valves. If you check with zero, everything passes and nothing fits.", { best: 1, quality: 1, team: 1 }],
      ["Zero. A clash is a clash.", "Then you find the crashes and miss the near misses. Pipe on the screen is naked. In the building it wears a coat."]],
    'field-coordinator': ["When a trade tells you \"it doesn't fit\", don't solve it on the lift. What do you do?",
      ["Measure it, stop that piece, bring it to you.", "Good. That piece, not the whole crew. If you solve it up there, you've just moved the problem ten metres east, to somebody who isn't there.", { best: 1, team: 1 }],
      ["Find a quick way round it.", "I did that when I was young. Everyone was happy for a day. Then the next pipe arrived."]],
    'project-coordinator': ["Before you send an engineer a question about a ceiling, show it to me. Not because of the spelling. How many trades does one question touch, usually?",
      ["More than the one that asked.", "Three, on average. If you ask for one, you get an answer for one, and the other two have a new problem.", { best: 1, quality: 1, learn: 'process-rfi' }],
      ["Just the one that wrote it.", "It feels like that. But she answers the plumber, and the duct pays for it. Show me first."]],
    any: ["Don't tell a trade \"it'll fit somehow\". They believe it, and then they make it fit. Somehow.",
      ["What should I say instead?", "\"Wait here, I'll find out.\" It's a boring sentence. It has saved me more money than any software.", { best: 1, team: 1 }],
      ["They are professionals, they will manage.", "They will. Each of them, for himself. That's exactly the problem."]],
  },
  react: [
    { when: (c) => c.did('rfi:chase', 60), say: ["Somebody measured the drain and sent her a real number. I'm told that was you. I've been in this trade for twenty-six years, and I'd like to shake your hand. That's all. I'm not good at this."] },
    { when: (c) => c.found('l4-tray-drain') || c.found('l4-duct-low'), say: ["You put the corridor on the list, with a dimension. Thank you. Most people come up here, say \"oh dear\" and go back down."] },
    { when: (c) => c.did('bim:corridor-l4', 60), say: ["I checked your route through the corridor. Drain untouched, duct flat where it has to be, room for an arm. I looked for the mistake for twenty minutes. It annoys me."] },
  ],
});

P('layout-bea', {
  intro: ["Please stop there. One more step and you're on my line. Thank you. Bea Lindqvist, field engineer. Do you know why I'm so careful with a bit of chalk?",
    ["Because everybody measures from it.", "Yes. Forty people will trust this line. If I'm out by five millimetres, all forty are out by five, and each one adds his own.", { best: 1, team: 1, learn: 'trade-survey' }],
    ["Because it rubs off.", "That too. I can snap it again in four minutes. What I can't do is un-build a wall that somebody set on a smudge."],
    ["It is only chalk, though.", "Until there's a wall on it. Then it's three days of work, and it's in the wrong place."]],
  hi: ["Hello. Behind the tripod, please. Good. Yes?", "I have eight minutes until the crew comes back from break. They're quiet minutes. Ask.", "If you moved an orange nail on your way here, tell me now. I won't be angry. I'll only be very disappointed."],
  more: "Yes. What else?",
  bye: ["Thank you, Bea.", "Mind the tripod on your way."],
  learn: { today: ['doc-sleeve-drawing', 'trade-formwork'], job: ['trade-survey', 'process-layout'] },
  ask: { today: 'What is next on your list?', job: 'What does a field engineer do?', wish: 'What do people do wrong when they measure?', story: 'Have you ever been wrong?' },
  today: (c) => (c.pour === 'before' ? ["The deck for pour fourteen. I check it with the instrument the day before. Luis wants me there in the morning, when it's quiet. Half the sleeves won't be in yet. What would you tell him?",
    ["Edges in the morning, sleeves in the afternoon.", "That costs me a second set-up. But the edges are ready now, and I'd rather set up twice than guess once. Good.", { best: 1, quality: 1, schedule: 1 }],
    ["Afternoon. You can only check what is there.", "Yes. Then please get me one hour with nobody on the mat. The instrument can't see through people.", { quality: 1, team: 1 }],
    ["Morning, and trust the drawing for the rest.", "Sleeve S-02 is on the drawing. It isn't on the deck. I was up there an hour ago.", { quality: -1 }]]
    : ["The slab from pour fourteen. I measure what we really got: edges, heights, where the sleeves ended up. Luis says it's perfect. What do I need from you?",
      ["A clear floor before anything gets stacked.", "Exactly that. One morning without pallets. After that nobody will ever see that slab again.", { best: 1, quality: 1 }],
      ["If Luis says it is good, move on.", "Luis is very good. He's also not the one who has to hang glass from it. Ana needs the numbers before her units are shipped."]]),
  job: ["I put the building on the floor at full size, before somebody builds it. Grid, heights, walls, anchors. After the pour I measure what we really made. Those are two different buildings, every time.",
    ["How do you know that you are right?", "I don't assume it. I start at one control point and finish at another. If it doesn't close, I do it again. And a second person checks whatever gets cast in concrete.", { best: 1, learn: 'process-layout' }],
    ["How different are they?", "A few millimetres, if Luis is in a good mood. Ana's brackets can take that, as long as she hears it before her glass ships."]],
  wish: ["They measure from the last thing somebody built. A wall, a column, a door frame. It stands right there, so it feels true. Measure from the line.",
    ["Even if the wall is right next to me?", "Then most of all. It's convenient. That's how it gets you.", { best: 1, quality: 1 }],
    ["The wall was measured from the line too.", "Yes, with an error. Yours comes on top of it. After five walls, the last bed doesn't fit in its room."]],
  story: ["Once. A tennis court, for my cousin. No control points, one tape, two friends and some beer.",
    ["And how was it?", "It's a very good court. It's also eleven centimetres on the neighbour's land. We play there, and we're extremely nice to the neighbour."],
    ["Beer was the mistake.", "The beer came after. The mistake was that nobody checked. One of us read the wrong side of the tape, and two of us nodded.", { best: 1 }]],
  role: {
    'field-coordinator': ["You'll ask me for lines. Everybody asks at seven for eight o'clock. When do you ask?",
      ["Two days before, with the drawing number.", "Then you'll get them checked, dated and on time. You're now ahead of nine other people.", { best: 1, team: 1, schedule: 1 }],
      ["As soon as the crew needs them.", "Then they get them fast, or they get them right. I only do one of those, so they'll wait."]],
    qaqc: ["I've got a request. When you find something out of place, write which control you measured from. Otherwise we'll argue for a week about who's wrong.",
      ["Grid line, offset, and the date.", "Yes. Then it takes me five minutes to agree with you. Or not.", { best: 1, quality: 1, team: 1 }],
      ["I measure from whatever is closest.", "Then we're both right, and the wall is still in the wrong place."]],
    vdc: ["You send me points from the model. Last month there were four hundred, and nine were from the old version. How do we stop that?",
      ["Every file gets a revision and a date in its name.", "And I refuse the ones that don't have it. Even from you. I'd be sorry, but I'd do it.", { best: 1, quality: 1, learn: 'process-document-control' }],
      ["You would notice if something looked wrong.", "Nine out of four hundred? They looked perfect. They were nicely in the wrong place."]],
    superintendent: ["I need the floor for one hour before the framers. Empty and swept. You're the only one who can give me that.",
      ["Six to seven, nobody else up here.", "That's perfect. I'll bring my own broom, just in case.", { best: 1, team: 1, schedule: 1 }],
      ["Can you not work around them?", "I can work around people. I can't see through them. An hour now, or a wall twice."]],
    any: ["Don't step on lines, don't move nails, and if you do, tell me at once. That's really all.",
      ["And if somebody else does it?", "Then tell me who was here, not so I can shout. So I know which lines to check again.", { best: 1, team: 1 }],
      ["People have to walk somewhere.", "They do. That's why there's a taped path. It's a very nice path. Nobody uses it."]],
  },
  react: [
    { when: (c) => c.found('l6-sleeve-missing'), say: ["You found that S-02 was missing on the deck. Before the concrete. You saved Rosa a core and Wes a bad mood. I put a tick next to your name. I only have three ticks."] },
    { when: (c) => c.did('field:layout-check', 70), say: ["I saw your layout check. You measured the diagonals. Hardly anybody measures the diagonals. I was, for me, quite moved."] },
    { when: (c) => c.found('l5-core-mark'), say: ["That core mark beside the column, you called it before the drill was plugged in. Good. I've got a scan of that strip now. It's full of steel."] },
  ],
});

P('firstaid-omar', {
  intro: ["Hello, hello! Omar, first aid and gate. Card, please. No, that's your gym. The hazard card: what are you doing today, what could bite you, what will you do about it?",
    ["What should I write as my task?", "What you're really doing. \"Work\" isn't a task. \"Walking Level 5 under the props\" is a task. Then I know where to look if you don't come back down.", { best: 1, safety: 1, team: 1 }],
    ["I already did one yesterday.", "And yesterday you were safe, congratulations! Today there's a new hole, a new crane load and more wind. Two minutes, my friend."],
    ["I am only going to the trailer.", "Then no card. But you'd be amazed how many people were only going to the trailer, and I found them on the roof."]],
  hi: ["Hello! Hat, glasses, smile. Two out of three, I'll let you through.", (c) => (c.morning ? "Good morning! A hundred and ninety in already, and one of them forgot his boots." : "Still in one piece? That's my favourite kind of visitor."), "You look hungry. Is that a medical question or a normal one?"],
  more: "Sure, sure, ask.",
  bye: ["See you later, Omar.", "Come back with everything you left with!"],
  learn: { today: ['process-emergency-response'], job: ['safety-first-aid'], wish: ['process-emergency-response'] },
  ask: { today: 'What is on your mind at the gate?', job: 'What do people come to you with?', wish: 'What should I do if somebody gets hurt?', story: 'What did you do before this?' },
  today: (c) => (c.pour === 'after' ? ["Deliveries. Three trucks stood on the fire lane yesterday, \"just for a minute\". I timed it: eighteen minutes. The driver's nice, he brings me oranges. What do I do with him?",
    ["No booking, no gate. Even with oranges.", "It hurts me, but yes. And I tell him why. Next week he'll have a booking, and I'll still have oranges.", { best: 1, safety: 1 }],
    ["Let him, but stay beside the truck.", "I did that. Then somebody at the other gate cut his hand, and I was guarding a truck."]]
    : ["Thursday. The mixers want to line up from half past four, on the same road an ambulance has to use. Ray likes them close. What do we do?",
      ["Keep one lane clear, with a person on it.", "Yes. A spotter with a radio, and the trucks wait outside until they're called. If something happens, I don't want to be moving concrete.", { best: 1, safety: 1, team: 1 }],
      ["In an emergency the trucks will move.", "Mixers, full, backwards, in the dark? Four minutes per truck, my friend. I timed that too."],
      ["Send the ambulance to the other gate.", "Gate B is the way out, and nobody there knows the way to the hoist. We could do it, but then we plan it today and tell the dispatcher. Not on Thursday.", { team: 1 }]]),
  job: ["Eyes and hands. Dust in the eye, a cut on the hand, and the gloves are always in the back pocket. Please come with the small ones too. A small cut I don't see is a big one by Friday.",
    ["Do people tell you things?", "Everything! You hold somebody's hand with a bandage, and they tell you who took the guardrail off. I never say who. I tell Ife where to look.", { best: 1 }],
    ["Do some people hide an injury?", "They're afraid of the eighty-seven on that board. So I tell them: the number's there for you. You're not there for the number.", { safety: 1 }]],
  wish: ["Call me. Don't move him, don't clean up, don't drive him yourself. Somebody stays with him. And there's one thing that everybody forgets. Which one?",
    ["Somebody at the gate to guide the ambulance.", "Yes! Nine people point in nine directions. One person, one vest, big arms. That's worth two minutes, and two minutes can be everything.", { best: 1, safety: 1 }],
    ["Staying with the person.", "No, people are good at that, they're kind. What they forget is the gate. The ambulance comes, and nobody's there to show it the way."],
    ["Taking photos of what happened.", "That comes later, and Ife does it. What costs us minutes is the gate. Send one person there to wave."]],
  story: ["I drove an ambulance for eleven years. One night we came to a building site, a big one, no signs. We could hear the man. We couldn't find the stairs.",
    ["Did you reach him in time?", "We did. He was lucky, it took nine minutes. That's why the arrows here are as big as a dog, and why every visitor gets a map from me."],
    ["That is why you ask where people go.", "You see it! The card isn't paper for the office. It's how I find you.", { best: 1, team: 1 }]],
  role: {
    hse: ["Ife says you're one of us. Then you can help me. The stretcher basket is on Level 5, and the crane is on Level 6 all day. If somebody's hurt up there, how do we get him down?",
      ["Hoist first, crane as backup, and we practise it.", "Practise! That's the word. The last drill took fourteen minutes, because nobody had the key for the hoist after five.", { best: 1, safety: 1, learn: 'process-emergency-response' }],
      ["The fire service brings its own equipment.", "They do. They also need somebody who knows that stair B is blocked by formwork this week. That's us."]],
    superintendent: ["You move stairs, gates and roads around every week, and that's fine. But tell me the evening before, or I'll send an ambulance to a gate that isn't there anymore.",
      ["You get the site map every evening.", "One page! With a big arrow. I'll hang it next to the coffee, then even the plasterers will read it.", { best: 1, safety: 1, team: 1 }],
      ["It is all in the meeting minutes.", "I'm at the gate during the meeting. Somebody has to be. One page, please."]],
    any: ["If you take a visitor in, he's yours until he's out again. Hat, boots, and he stays next to you. Deal?",
      ["Deal. In together, out together.", "That's it. I once lost an accountant for two hours. He was fine. He was in the pump room, he liked it there.", { best: 1, safety: 1 }],
      ["He can find his own way out.", "So could the accountant. It took two hours, and half the site was looking for him."]],
  },
  react: [
    { when: (c) => c.did('safety:emergency', 60), say: ["I heard you ran the emergency drill. Somebody at the gate, somebody at the stairs, one voice on the radio. That's how it goes when it goes well."] },
    { when: (c) => c.day >= 2, say: ["You came back! That's always my first good sign. Same card, new day. What's different out there today?",
      ["I have not looked yet.", "Honest! Then take the card with you, look for two minutes, fill it in up there. That's allowed.", { best: 1, team: 1 }],
      ["Nothing. Same as yesterday.", "On a building site? My friend, yesterday that crane was pointing the other way."]] },
    { when: (c) => c.kpi('safety') < 60, say: ["Eleven bandages this week. Normally it's four. Nobody's told me anything, but my box is getting empty, and that's a number too. I've told Ife."] },
  ],
});

/* -------------------------------------------------------------------- wiring -------------------------------------------------------------------- */

export default {
  id: 'dialogues-leads',
  init(sim) {
    for (const id in PEOPLE) for (const which of ['', 'intro', 'day']) {
      const talk = (s, n) => compile(id, PEOPLE[id], context(sim), n || sim.npc.get(id), which); // npc.js calls it for every conversation; the getters let the validator read it like a plain dialogue
      Object.defineProperties(talk, { nodes: { get: () => talk(sim).nodes }, start: { get: () => talk(sim).start } }); sim.npc.addDialogue(which ? `${id}-${which}` : id, talk);
    }
    sim.bus.on('app:task', ({ app, task, score }) => { const k = `apps.leads.did.${app}:${task}`; sim.state.set(k, Math.max(sim.state.get(k) ?? 0, score ?? 0)); });
    sim.bus.on('npc:dialogue-end', ({ id, dialogue }) => { if (PEOPLE[id] && String(dialogue).startsWith(id)) sim.npc.say(id, PEOPLE[id].bye[1]); });
    this.update(0, sim);
  },
  // Floors are built when the player gets there, so people keep arriving. Each one gets their own conversation; a zone's local one becomes a question inside it.
  update(dt, sim) {
    const list = sim.npc.list; if (this.seen === list.length) return; this.seen = list.length;
    for (const n of list) if (PEOPLE[n.id] && !n.lead) { n.lead = true; if (n.dialogue && n.dialogue !== n.id) n.siteTalk = n.dialogue; n.dialogue = n.id; }
  },
};
