// Every feature module, in load order. A module that is missing or throws is skipped and logged: it can never take the game down.
// boot:true = imported and initialised before the first frame. The rest load right after, behind the title screen.
export const MODULES = [
  // looks and parts
  { id: 'materials', path: './world/materials.js' }, { id: 'props-site', path: './world/props_site.js' }, { id: 'props-mep', path: './world/props_mep.js' }, { id: 'props-interior', path: './world/props_interior.js' }, { id: 'props-medical', path: './world/props_medical.js' },
  // world
  { id: 'sky', path: './world/sky.js' }, { id: 'terrain', path: './world/terrain.js' }, { id: 'city', path: './world/city.js' }, { id: 'structure', path: './world/structure.js' }, { id: 'facade', path: './world/facade.js' },
  { id: 'b1', path: './world/zone_b1.js' }, { id: 'l1', path: './world/zone_l1.js' }, { id: 'l2', path: './world/zone_l2.js' }, { id: 'l3', path: './world/zone_l3.js' }, { id: 'l4', path: './world/zone_l4.js' }, { id: 'l5', path: './world/zone_l5.js' }, { id: 'l6', path: './world/zone_l6.js' },
  { id: 'steelwing', path: './world/steelwing.js' }, { id: 'excavation', path: './world/excavation.js' }, { id: 'yard', path: './world/yard.js' }, { id: 'trailers', path: './world/trailers.js' }, { id: 'icra', path: './world/icra.js' },
  // machines
  { id: 'machines', path: './machines/machines.js' }, { id: 'towercrane', path: './machines/towercrane.js' }, { id: 'mobilecrane', path: './machines/mobilecrane.js' }, { id: 'earthworks', path: './machines/earthworks.js' }, { id: 'lifts', path: './machines/lifts.js' }, { id: 'hoist', path: './machines/hoist.js' }, { id: 'concrete', path: './machines/concrete.js' }, { id: 'traffic', path: './machines/traffic.js' },
  // people
  { id: 'npc', path: './characters/npc.js' }, { id: 'crew', path: './characters/crew.js' }, { id: 'dialogues-leads', path: './content/dialogues_leads.js' }, { id: 'dialogues-trades', path: './content/dialogues_trades.js' },
  // systems
  { id: 'audio', path: './audio/audio.js' }, { id: 'score', path: './systems/score.js' }, { id: 'inspect', path: './systems/inspect.js' }, { id: 'missions', path: './systems/missions.js' }, { id: 'incidents', path: './systems/incidents.js' }, { id: 'events', path: './systems/events.js' }, { id: 'cloudsave', path: './systems/cloudsave.js' },
  { id: 'hud', path: './ui/hud.js' }, { id: 'title', path: './ui/title.js' }, { id: 'onboarding', path: './systems/onboarding.js' },
  // tablet apps
  { id: 'home', path: './apps/home.js' }, { id: 'map', path: './apps/map.js' }, { id: 'schedule', path: './apps/schedule/app.js' }, { id: 'fourd', path: './apps/fourd.js' }, { id: 'pullplan', path: './apps/pullplan.js' }, { id: 'bim', path: './apps/bim.js' }, { id: 'drawings', path: './apps/drawings.js' }, { id: 'rfi', path: './apps/rfi.js' }, { id: 'submittals', path: './apps/submittals.js' },
  { id: 'finance', path: './apps/finance.js' }, { id: 'field', path: './apps/field.js' }, { id: 'quality', path: './apps/quality.js' }, { id: 'safety', path: './apps/safety.js' }, { id: 'meetings', path: './apps/meetings.js' }, { id: 'inbox', path: './apps/inbox.js' }, { id: 'academy', path: './apps/academy.js' }, { id: 'mentor', path: './apps/mentor.js' }, { id: 'career', path: './apps/career.js' }, { id: 'settings', path: './apps/settings.js' },
  // content
  { id: 'content-trades', path: './content/trades.js' }, { id: 'content-machines', path: './content/machines.js' }, { id: 'content-roles', path: './content/roles.js' }, { id: 'content-process', path: './content/process.js' }, { id: 'content-glossary', path: './content/glossary.js' }, { id: 'content-quizzes', path: './content/quizzes.js' },
  { id: 'missions-field', path: './content/missions_field.js' }, { id: 'missions-office', path: './content/missions_office.js' }, { id: 'missions-safety', path: './content/missions_safety.js' }, { id: 'missions-technical', path: './content/missions_technical.js' },
];
