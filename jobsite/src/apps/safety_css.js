// Styles for the Safety app. Everything sits on white sheets with ink rules; marks go in the margin like a checked drawing.
export const CSS = `
.app-safety{--m:14px;isolation:isolate}
.app-safety h2,.app-safety h3{font-family:var(--head);font-weight:700;line-height:1.05;margin:0}
.app-safety h2{font-size:26px}.app-safety h3{font-size:21px}.app-safety p{margin:0}
.app-safety button{text-align:left;font-family:inherit}
.app-safety .btn{text-align:center}
.app-safety .ico{flex:none}
.app-safety.sf-in-task{overflow:hidden;padding-bottom:0}
/* hub */
.app-safety .sf-hub{min-height:100%;display:flex;flex-direction:column}
.app-safety .sf-nav{display:flex;overflow-x:auto;background:var(--paper);border-bottom:1.5px solid var(--ink);scrollbar-width:none;position:sticky;top:0;z-index:4}
.app-safety .sf-nav::-webkit-scrollbar{display:none}
.app-safety .sf-nav button{flex:1 0 auto;padding:0 9px;min-height:48px;font-weight:600;color:var(--ink-2);text-align:center;white-space:nowrap}
.app-safety .sf-nav button[aria-selected=true]{color:var(--ink);background:var(--hl)}
.app-safety .sf-page{max-width:1080px;width:100%;margin:0 auto;padding:var(--m);display:grid;gap:var(--m);align-items:start}
.app-safety .sf-sheet{background:var(--paper);border:1.5px solid var(--ink)}
.app-safety .sf-sh{padding:14px 14px 10px}.app-safety .sf-sh p{color:var(--ink-2);margin-top:5px}
.app-safety .sf-tb{display:flex;flex-wrap:wrap;border-top:1.5px solid var(--ink);overflow:hidden}
.app-safety .sf-tb div{flex:1 1 108px;padding:6px 10px 7px 14px;box-shadow:inset -1px -1px 0 var(--line);margin:0 -1px -1px 0}
.app-safety small{font-size:14px;color:var(--ink-2)}
.app-safety .sf-tb small,.app-safety .sf-tb b{display:block;line-height:1.25}.app-safety .sf-tb small{font-size:13px}.app-safety .sf-tb b{font:600 18px/1.15 var(--head)}
.app-safety .pad{padding:0 14px 14px}.app-safety .sf-small{font-size:15px;color:var(--ink-2)}
.app-safety .sf-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));border-top:1px solid var(--line)}
.app-safety .sf-field{padding:8px 14px;border-bottom:1px solid var(--line)}.app-safety .sf-field small,.app-safety .sf-field span{display:block}.app-safety .sf-field span{font-weight:600;line-height:1.3}
.app-safety .sf-day{display:block;width:100%}
.app-safety .sf-reg{display:grid}
.app-safety .sf-reg>button{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:4px 10px;align-items:center;min-height:62px;padding:10px 14px;border-top:1px solid var(--line);width:100%}
.app-safety .sf-reg>button:active{background:var(--hl)}
.app-safety .sf-reg .t{font:600 20px/1 var(--head)}.app-safety .sf-reg b{display:block;line-height:1.25}.app-safety .sf-reg small{display:block;line-height:1.3;margin-top:2px}
.app-safety .sf-tick{width:30px;height:30px;border:2px solid var(--ink);display:grid;place-items:center;color:var(--green);position:relative}
.app-safety .sf-tick.done{border-color:var(--green)}
.app-safety .sf-score{display:grid;justify-items:center;gap:2px;font:600 16px/1 var(--head);color:var(--green);min-width:34px}
.app-safety .sf-floors{border-top:1.5px solid var(--ink)}
.app-safety .sf-floor{display:grid;grid-template-columns:62px minmax(0,1fr) auto;width:100%;border-bottom:7px solid #c3c8c9;box-shadow:inset 0 -1.5px 0 var(--ink);min-height:64px}
.app-safety .sf-floor:active{background:var(--hl)}
.app-safety .sf-floor>span{padding:9px 10px 10px 14px}.app-safety .sf-floor .lv{font:700 24px/1.05 var(--head);border-right:1.5px solid var(--ink);padding-right:4px}
.app-safety .sf-floor b{display:block;line-height:1.25}.app-safety .sf-floor small{display:block;line-height:1.3;margin-top:2px}.app-safety .sf-floor .hd{text-align:right;font:600 20px/1.05 var(--head)}.app-safety .sf-floor .hd small{font:500 13px/1 var(--body);margin-top:4px}
.app-safety .sf-doc{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;padding:11px 14px;border-top:1px solid var(--line);min-height:56px;align-items:center;width:100%}
.app-safety button.sf-doc:active{background:var(--hl)}
.app-safety .sf-doc b{display:block;line-height:1.25}.app-safety .sf-doc small{display:block;line-height:1.3;margin-top:2px}
.app-safety .sf-state{font-weight:700;font-size:15px;white-space:nowrap}.app-safety .sf-state.green{color:var(--green)}.app-safety .sf-state.red{color:var(--red)}.app-safety .sf-state.blue{color:var(--blue)}.app-safety .sf-state.hl{background:var(--hl);padding:2px 7px}
.app-safety .sf-text{padding:0 14px 14px;display:grid;gap:9px}.app-safety .sf-text ul,.app-safety .sf-text ol{margin:0;padding-left:20px;display:grid;gap:6px}.app-safety .sf-text h3{margin-top:6px}
.app-safety .sf-backrow{display:flex;align-items:center;gap:4px;min-height:44px;font-weight:600;color:var(--blue);margin:-6px 0 -4px}
.app-safety .sf-col{display:contents}.app-safety .sf-building,.app-safety .sf-seen{order:1}.app-safety .sf-seen{order:2}
.app-safety .sf-table{overflow-x:auto}.app-safety .sf-table table{border-collapse:collapse;width:100%;font-size:15px}.app-safety .sf-table th{text-align:left;font-weight:600;color:var(--ink-2);border-bottom:1.5px solid var(--ink);padding:7px 10px;vertical-align:bottom}.app-safety .sf-table td{border-bottom:1px solid var(--line);padding:8px 10px;vertical-align:top}.app-safety .sf-table th:first-child,.app-safety .sf-table td:first-child{padding-left:14px}
.app-safety .sf-table.dense table{font-size:14px}.app-safety .sf-table.dense th,.app-safety .sf-table.dense td{padding-left:5px;padding-right:5px}.app-safety .sf-table.dense th:first-child,.app-safety .sf-table.dense td:first-child{padding-left:14px;white-space:nowrap}
.app-safety .sf-charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));border-top:1px solid var(--line)}
.app-safety .sf-chart{padding:12px 14px 8px;box-shadow:inset -1px -1px 0 var(--line)}.app-safety .sf-chart>b{display:block;line-height:1.2}.app-safety .sf-chart svg{display:block;width:100%;height:auto;margin-top:4px;touch-action:pan-y}
.app-safety .sf-chart small{display:block;line-height:1.3}
.app-safety .sf-big{font:700 46px/1 var(--head)}
.app-safety .sf-ghs{display:flex;gap:4px;flex-wrap:wrap}.app-safety .sf-ghs svg{width:50px;height:50px}
/* scenes */
.app-safety .sf-scene{background:#fff}.app-safety .sf-svg{display:block;width:100%;height:auto;touch-action:manipulation}
.app-safety .sf-spot{cursor:pointer;outline:none}.app-safety .sf-spot:focus-visible circle{stroke:var(--blue);stroke-width:3}
/* task frame */
.app-safety .sf-task{height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto;background:var(--sheet)}
.app-safety .sf-taskhead{background:var(--paper);border-bottom:1.5px solid var(--ink);padding:9px 14px;display:flex;align-items:center;gap:10px;justify-content:space-between}
.app-safety .sf-steptitle{font:700 21px/1.05 var(--head)}
.app-safety .sf-ticks{list-style:none;display:flex;gap:4px;margin:0;padding:0;flex:none}
.app-safety .sf-ticks li{width:24px;height:24px;border:1.5px solid var(--ink-3);display:grid;place-items:center;font:600 15px/1 var(--head);color:var(--ink-2);background:#fff}
.app-safety .sf-ticks li[aria-current=step]{border-color:var(--ink);background:var(--hl);color:var(--ink)}.app-safety .sf-ticks li.good{border-color:var(--green);background:var(--green);color:#fff}.app-safety .sf-ticks li.bad{border-color:var(--red);background:var(--red);color:#fff}.app-safety .sf-ticks li.part{border-color:var(--ink);background:var(--ink);color:#fff}
.app-safety .sf-ticks.sf-hide{display:none}
.app-safety .sf-main{overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.app-safety .sf-inner{max-width:1080px;margin:0 auto;padding:var(--m);display:grid;gap:var(--m);grid-template-columns:minmax(0,1fr)}
.app-safety .sf-lead{display:grid;gap:8px}.app-safety .sf-lead:empty{display:none}
.app-safety .sf-foot{background:var(--paper);border-top:1.5px solid var(--ink);display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 14px calc(8px + var(--sb))}
.app-safety .sf-hint{font-size:15px;color:var(--ink-2);line-height:1.3}.app-safety .sf-go{min-width:128px;flex:none}.app-safety .btn:disabled{opacity:.32}
.app-safety .sf-split{display:grid;gap:var(--m);grid-template-columns:minmax(0,1fr)}.app-safety .sf-left,.app-safety .sf-right{display:grid;gap:12px;align-content:start}
.app-safety .has-scene .sf-left{margin:0 calc(var(--m)*-1);border-block:1.5px solid var(--ink);background:#fff;gap:0}.app-safety .has-scene>.sf-split:first-of-type:nth-child(2){margin-top:0}
/* form rows */
.app-safety .sf-pick{background:var(--paper);border:1.5px solid var(--ink)}
.app-safety .sf-sheet .sf-pick{border-width:1.5px 0 0}.app-safety .sf-fields+.pad{padding-top:12px}.app-safety .sf-row+.sf-row{border-top:1px solid var(--line)}
.app-safety .sf-opt{display:grid;grid-template-columns:24px minmax(0,1fr) 24px;gap:11px;width:100%;padding:12px 8px 12px 12px;min-height:50px;align-items:start;line-height:1.35}
.app-safety .sf-opt small{display:block;margin-top:2px;line-height:1.35}.app-safety .sf-opt small.lab{margin:0 0 1px;font-size:13px}
.app-safety .sf-box,.app-safety .sf-dot,.app-safety .sf-num{width:22px;height:22px;border:2px solid var(--ink);background:#fff;display:grid;place-items:center;position:relative}
.app-safety .sf-dot{border-radius:50%}
.app-safety .sf-opt[aria-checked=true]{background:var(--hl)}
.app-safety .sf-opt[aria-checked=true] .sf-box::before,.app-safety .sf-opt[aria-checked=true] .sf-box::after{content:'';position:absolute;left:50%;top:50%;width:19px;height:2.5px;background:var(--ink);transform:translate(-50%,-50%) rotate(45deg)}.app-safety .sf-opt[aria-checked=true] .sf-box::after{transform:translate(-50%,-50%) rotate(-45deg)}
.app-safety .sf-opt[aria-checked=true] .sf-dot::after{content:'';width:10px;height:10px;border-radius:50%;background:var(--ink)}
.app-safety .sf-num{font:700 16px/1 var(--head);font-style:normal;width:24px;height:24px}.app-safety .sf-opt[aria-checked=true] .sf-num{background:var(--ink);color:#fff}
.app-safety .locked .sf-opt{cursor:default}.app-safety .locked .sf-opt[aria-checked=true]{background:#fff6b8}
.app-safety .sf-opt.is-off{color:var(--ink-3)}.app-safety .sf-opt.is-off .sf-dot{border-color:var(--ink-3)}
.app-safety .sf-mark{display:inline-grid;place-items:center;width:24px;height:24px;flex:none}.app-safety .sf-mark.good{color:var(--green)}.app-safety .sf-mark.bad{color:var(--red)}.app-safety .sf-mark svg{stroke-width:3.2}
.app-safety .sf-why p{padding:8px 12px 12px 47px;font-size:15px;line-height:1.4;color:var(--ink-2)}.app-safety .sf-why p.bad,.app-safety .sf-reply p.bad{color:#b32014}.app-safety .sf-why p.missed,.app-safety .sf-reply p.missed{color:var(--blue)}
.app-safety .sf-decide{display:grid;gap:8px}.app-safety .sf-q{font-weight:600;font-size:17px;line-height:1.35}
.app-safety .sf-reply{display:grid;gap:8px}.app-safety .sf-reply p{line-height:1.45}.app-safety .sf-reply:empty{display:none}.app-safety .sf-reply p.good{color:#14683a}
.app-safety .sf-inline{justify-self:end}
.app-safety .sf-verdict{background:var(--paper);border:1.5px solid var(--ink);padding:12px 14px 13px;display:grid;gap:7px}.app-safety .sf-verdict.good{border-color:var(--green)}.app-safety .sf-verdict.bad{border-color:var(--red)}
.app-safety .sf-decide+.sf-verdict{margin-top:14px}.app-safety .sf-verdict-h{display:flex;gap:8px;align-items:center}
.app-safety .sf-note{display:grid;grid-template-columns:24px minmax(0,1fr);gap:8px;padding:8px 0;line-height:1.4;font-size:15px}.app-safety .sf-note.good .ico{color:var(--green)}.app-safety .sf-note.bad .ico{color:var(--red)}.app-safety .sf-note .ico{margin-top:1px}
.app-safety .sf-found{margin:0;padding:0;list-style:none;counter-reset:f;display:grid}.app-safety .sf-found li{counter-increment:f;position:relative;padding:8px 0 9px 36px;border-top:1px solid var(--line)}.app-safety .sf-found li::before{content:counter(f);position:absolute;left:0;top:8px;width:24px;height:24px;display:grid;place-items:center;border:2px solid var(--red);color:var(--red);font:700 16px/1 var(--head);background:#fff}.app-safety .sf-found li.missed::before{border-color:var(--blue);color:var(--blue)}.app-safety .sf-found b{display:block;line-height:1.3}.app-safety .sf-found small{display:block;line-height:1.35;margin-top:2px}
/* risk matrix */
.app-safety .sf-chips{display:grid;gap:0;background:#fff;border:1.5px solid var(--ink)}.app-safety .sf-chip{display:flex;gap:10px;align-items:center;min-height:46px;padding:6px 12px;border-top:1px solid var(--line);line-height:1.25}.app-safety .sf-chip:first-child{border-top:0}.app-safety .sf-chip b,.app-safety .sf-matrix i{width:26px;height:26px;display:grid;place-items:center;background:var(--ink);color:#fff;font:700 17px/1 var(--head);flex:none;font-style:normal}.app-safety .sf-chip[aria-pressed=true]{background:var(--hl)}
.app-safety .sf-matrix{display:grid;grid-template-columns:68px repeat(4,minmax(0,1fr));background:#fff;border:1.5px solid var(--ink)}
.app-safety .sf-matrix>span{font-size:14px;font-weight:600;line-height:1.15;padding:7px 4px;display:grid;place-items:center;text-align:center}.app-safety .sf-matrix .corner{color:var(--ink-2);font-size:13px}
.app-safety .sf-matrix .cell{min-height:62px;border:0;box-shadow:inset 1px 1px 0 var(--ink);display:flex;flex-wrap:wrap;gap:3px;align-content:center;justify-content:center;padding:4px}.app-safety .cell.hi{background:#f3a79f}.app-safety .cell.md{background:#fff0a0}.app-safety .cell.lo{background:#fff}
.app-safety .sf-matrix i.good{background:var(--green)}.app-safety .sf-matrix i.bad{background:var(--red)}.app-safety .sf-matrix i.ours{background:#fff;color:var(--blue);box-shadow:inset 0 0 0 2px var(--blue)}
/* sorter */
.app-safety .sf-sorter{position:relative;display:grid;gap:12px}.app-safety .sf-hand{position:sticky;top:0;z-index:3;background:var(--sheet);padding:2px 0 6px;display:grid;gap:6px}.app-safety .sf-cap{font-size:15px;color:var(--ink-2)}
.app-safety .sf-card{background:var(--hl);border:2px solid var(--ink);padding:14px;font-weight:600;font-size:17px;line-height:1.3;touch-action:none;cursor:grab;min-height:52px}.app-safety .sf-card.lifted{opacity:.35}.app-safety .sf-ghost{position:absolute;left:0;top:0;z-index:9;pointer-events:none;opacity:1!important}
.app-safety .sf-bins{background:#fff;border:1.5px solid var(--ink)}.app-safety .sf-bin{padding:9px 12px;border-top:1px solid var(--line);min-height:54px;cursor:pointer}.app-safety .sf-bin:first-child{border-top:0}.app-safety .sf-bin.over{background:#fff6b8}
.app-safety .sf-binhead{display:flex;gap:10px;align-items:center}.app-safety .sf-binhead b,.app-safety .sf-binhead small{display:block;line-height:1.25}.app-safety .sf-n{width:26px;height:26px;border:2px solid var(--ink);display:grid!important;place-items:center;font:700 17px/1 var(--head);flex:none}
.app-safety .sf-in{display:grid;gap:5px;padding-left:36px}.app-safety .sf-in:not(:empty){margin-top:7px}.app-safety .sf-placed button{display:flex;gap:6px;align-items:center;min-height:40px;padding:6px 10px;border:1.5px solid var(--ink);background:#fffbe0;width:100%;line-height:1.3;font-size:15px}.app-safety .sf-placed.is-good button{border-color:var(--green);background:#fff}.app-safety .sf-placed.is-bad button{border-color:var(--red);background:#fff}.app-safety .sf-placed small{display:block;padding:3px 0 5px;color:#b32014;line-height:1.35}.app-safety .sf-placed small.ok{color:var(--ink-2)}
.app-safety .sf-time{font:600 17px/1 var(--head)}
/* slider and segments */
.app-safety .sf-slider{background:#fff;border:1.5px solid var(--ink);padding:9px 12px 8px}.app-safety .sf-sl-head{display:flex;justify-content:space-between;gap:10px;align-items:baseline;line-height:1.25}.app-safety .sf-out{font:700 24px/1 var(--head);white-space:nowrap}
.app-safety .sf-sl-row{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:4px}.app-safety .sf-nudge{width:44px;height:44px;display:grid;place-items:center}
.app-safety input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:44px;background:none;margin:0;touch-action:pan-y}
.app-safety input[type=range]::-webkit-slider-runnable-track{height:12px;border-bottom:2px solid var(--ink);background:repeating-linear-gradient(90deg,var(--ink-3) 0 1.5px,transparent 1.5px 10%)}
.app-safety input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;background:var(--hl);border:2px solid var(--ink);margin-top:-10px;border-radius:2px}
.app-safety input[type=range]::-moz-range-track{height:2px;background:var(--ink)}.app-safety input[type=range]::-moz-range-thumb{width:26px;height:26px;background:var(--hl);border:2px solid var(--ink);border-radius:2px}
.app-safety input[type=range]:disabled{opacity:.6}.app-safety .sf-sl-marks{display:flex;justify-content:space-between;font-size:13px;color:var(--ink-2);padding:0 48px}
.app-safety .sf-seg{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);border:1.5px solid var(--ink);background:#fff}.app-safety .sf-seg button{min-height:46px;padding:5px 3px;font-size:15px;text-align:center;font-weight:600;line-height:1.2;box-shadow:-1px 0 0 var(--line)}.app-safety .sf-seg button:first-child{box-shadow:none}.app-safety .sf-seg button[aria-checked=true]{background:var(--hl);box-shadow:inset 0 0 0 1px var(--ink)}
.app-safety .sf-meters{display:grid;grid-template-columns:1fr auto;gap:18px;padding:9px var(--m) 11px;align-items:end;border-top:1px solid var(--line)}.app-safety .sf-meters b{display:block;font:700 26px/1 var(--head)}.app-safety .sf-meters b.over{color:var(--red)}.app-safety .sf-meters .meter{margin-top:7px;height:12px;border-radius:0;background:var(--sheet);box-shadow:inset 0 0 0 1.5px var(--ink)}
.app-safety .sf-read{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));background:#fff;border:1.5px solid var(--ink)}.app-safety .sf-read div{padding:8px 12px;box-shadow:inset -1px 0 0 var(--line)}.app-safety .sf-read div:last-child{box-shadow:none}.app-safety .sf-read small{display:block;font-size:13px;line-height:1.2}.app-safety .sf-read b{font:700 24px/1.1 var(--head)}.app-safety .sf-read .warn b{color:var(--red)}.app-safety .sf-read .ok b{color:var(--green)}
.app-safety .sf-quotes{display:grid;gap:12px}.app-safety blockquote{margin:0;background:#fff;border:1.5px solid var(--ink);padding:11px 14px}.app-safety blockquote p{font-size:17px}.app-safety cite{font-style:normal;font-size:14px;color:var(--ink-2)}
.app-safety .sf-tag2{font-weight:700}
.app-safety .sf-clock{display:flex;align-items:baseline;justify-content:space-between;padding:7px var(--m) 9px;background:var(--ink);color:#fff}.app-safety .sf-clock small{color:#d3d6d6}.app-safety .sf-clock b{font:700 38px/1 var(--head)}
.app-safety .sf-plainlog li::before{border-color:var(--green);color:var(--green)}.app-safety .sf-plainlog li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:baseline}
.app-safety .sf-icra .ch b{font:700 20px/1 var(--head)}.app-safety .sf-icra .cell{align-items:center}.app-safety .cell.cI,.app-safety .cell.cII{background:#fff}.app-safety .cell.cIII{background:#fff6b8}.app-safety .cell.cIV{background:#f9cdc7}.app-safety .cell.cV{background:#f0958b}
/* debrief */
.app-safety .sf-debrief>*:not(.sf-tb){margin:0 14px 14px}.app-safety .sf-debrief .sf-dhead{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;margin-top:16px}.app-safety .sf-debrief h2{font-size:32px}
.app-safety .sf-stamp{border:3px solid;padding:6px 10px 5px;transform:rotate(-5deg);text-align:center;flex:none;background:#fff;max-width:148px}.app-safety .sf-stamp b{display:block;font:700 23px/1 var(--head)}.app-safety .sf-stamp small{color:inherit;font-weight:600}.app-safety .sf-stamp.red{color:var(--red)}.app-safety .sf-stamp.green{color:var(--green)}.app-safety .sf-stamp.blue{color:var(--blue)}
.app-safety .sf-story{font-size:17px;line-height:1.5;max-width:68ch}.app-safety .sf-marks{list-style:none;padding:0;border-top:1px solid var(--line)}.app-safety .sf-marks li{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);align-items:center}.app-safety .sf-marks b,.app-safety .sf-marks small{display:block;line-height:1.3}.app-safety .sf-marks em{font:600 20px/1 var(--head)}
.app-safety .sf-take{padding-left:20px;display:grid;gap:7px;max-width:68ch}.app-safety .sf-ref{color:var(--ink-2);font-size:15px;max-width:75ch}.app-safety .sf-again{display:flex;justify-content:flex-end}
@media (min-width:760px){
 .app-safety .sf-split{grid-template-columns:minmax(0,1.12fr) minmax(0,1fr)}.app-safety .has-scene .sf-left{margin:0;border:1.5px solid var(--ink);position:sticky;top:0;align-self:start}
 .app-safety .sf-page.two{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.app-safety .sf-col{display:grid;gap:var(--m);align-content:start}
 .app-safety .sf-bins.five{grid-template-columns:repeat(5,1fr)}.app-safety .sf-sorter{grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);align-items:start}.app-safety .sf-split.even{grid-template-columns:minmax(0,1fr) minmax(0,1.35fr)}.app-safety .sf-debrief .sf-scene{max-width:560px}
}
@media (max-width:759px) and (min-height:501px){
 .app-safety .pin>.sf-split{display:flex;flex-direction:column}.app-safety .pin .sf-left{position:sticky;top:0;z-index:2}
}
@media (max-height:500px){
 .app-safety{--m:10px;--ts:1.15}.app-safety .sf-task{grid-template:minmax(0,1fr) auto/minmax(0,1fr) auto}.app-safety .sf-main{grid-column:1/-1;grid-row:1}
 .app-safety .sf-taskhead,.app-safety .sf-foot{grid-row:2;border:0;border-top:1.5px solid var(--ink);padding:4px 12px calc(4px + var(--sb))}.app-safety .sf-taskhead{justify-content:flex-start;flex-direction:row-reverse}.app-safety .sf-taskhead .sf-ticks{order:2}.app-safety .sf-steptitle{flex:1}.app-safety .sf-hint{text-align:right}.app-safety .sf-nav button{min-height:44px}
 .app-safety .has-scene .sf-left .sf-svg{max-height:calc(100dvh - 128px)}.app-safety .sf-matrix .cell{min-height:46px}
 .app-safety .sf-card{padding:9px 12px;min-height:44px}
}
@media (prefers-reduced-motion:reduce){.app-safety *{scroll-behavior:auto!important}}
`;
