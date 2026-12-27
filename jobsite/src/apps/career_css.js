// Styles for the Career app. White sheets, ink rules, yellow for the thing you are on.
export const CSS = `
.app-career{isolation:isolate}
.app-career h2,.app-career h3{font-family:var(--head);font-weight:700;line-height:1.02;margin:0;text-wrap:balance}.app-career h2{font-size:28px}.app-career h3{font-size:22px}.app-career p{margin:0;text-wrap:pretty}
.app-career button{text-align:left}.app-career .btn{text-align:center}
.app-career .cr-nav{display:flex;overflow-x:auto;background:var(--paper);border-bottom:2px solid var(--ink);scrollbar-width:none;position:sticky;top:0;z-index:4}.app-career .cr-nav::-webkit-scrollbar{display:none}
.app-career .cr-nav button{flex:1 0 auto;min-height:48px;padding:0 13px;font-weight:600;color:var(--ink-2);text-align:center;white-space:nowrap}.app-career .cr-nav button[aria-selected=true]{background:var(--hl);color:var(--ink);font-weight:700}
.app-career .cr{max-width:1120px;margin:0 auto;padding:12px 12px 28px;display:grid;gap:12px;align-items:start}
.app-career .cr-s{background:var(--paper);border:2px solid var(--ink)}.app-career .cr-s>header{padding:12px 14px 10px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 12px}.app-career .cr-s>header span{color:var(--ink-2);font-size:15px;text-align:right;line-height:1.25}
.app-career .cr-pad{padding:0 14px 14px}.app-career .cr-pad.top{padding-top:12px}
.app-career small{font-size:14.5px;line-height:1.35;color:var(--ink-2);display:block}
/* pass */
.app-career .cr-pass{display:grid;grid-template-columns:minmax(0,1fr) 132px}
.app-career .cr-pass .who{padding:14px 10px 14px 14px;display:grid;align-content:start;gap:3px}.app-career .cr-pass .who h2{font-size:34px;line-height:.95;overflow-wrap:anywhere}.app-career .cr-pass .who p{line-height:1.3}
.app-career .cr-pass .co{font-size:14.5px;font-weight:600;color:var(--ink-2)}
.app-career .cr-pass .hat{border-left:2px solid var(--ink);display:grid;place-items:center;padding:8px;background:var(--hl)}
.app-career .cr-name{display:inline-flex;align-items:center;gap:6px;min-height:44px;color:var(--blue);font-weight:600;justify-self:start}
.app-career .cr-cells{display:grid;grid-template-columns:repeat(4,1fr);border-top:2px solid var(--ink);margin:0}.app-career .cr-cells div{padding:7px 8px 8px 14px;border-left:1px solid var(--ink)}.app-career .cr-cells div:first-child{border-left:0}.app-career .cr-cells dt{font-size:14px;line-height:1.2;color:var(--ink-2)}.app-career .cr-cells dd{margin:0;font:700 26px/1.05 var(--head)}
@media(max-width:480px){.app-career .cr-cells div{padding-left:10px}}
/* rank ladder: the career as a building going up */
.app-career .cr-lad{display:grid;border-top:2px solid var(--ink)}
.app-career .cr-lad li{display:grid;grid-template-columns:96px minmax(0,1fr) auto;align-items:center;min-height:54px;gap:12px;padding-right:14px}.app-career .cr-lad{list-style:none;margin:0;padding:0}
.app-career .cr-lad li>svg{display:block;width:96px;height:100%;min-height:54px;align-self:stretch}
.app-career .cr-lad b{display:block;line-height:1.2}.app-career .cr-lad .now{background:var(--hl)}.app-career .cr-lad .now small{color:var(--ink)}.app-career .cr-lad .no b{font-weight:500;color:var(--ink-2)}
.app-career .cr-lad .xp{font:700 20px/1 var(--head)}.app-career .cr-lad .no .xp{color:var(--ink-3)}
/* stickers */
.app-career .cr-hat{display:block;width:100%;max-width:430px;margin:0 auto;height:auto}
.app-career .cr-st{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));border-top:2px solid var(--ink);overflow:hidden}
.app-career .cr-st button{display:grid;grid-template-columns:50px minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 14px;min-height:68px;box-shadow:1px 1px 0 var(--line);margin:0 1px 1px 0}.app-career .cr-st button:active{background:var(--hl)}
.app-career .cr-st button>svg{width:50px;height:50px;display:block}.app-career .cr-st b{display:block;line-height:1.2}.app-career .cr-st small{margin-top:2px}.app-career .cr-st .off b{font-weight:600;color:var(--ink-2)}
.app-career .cr-st em{font:700 18px/1 var(--head);font-style:normal;white-space:nowrap;color:var(--ink-2)}.app-career .cr-st em.ok{color:var(--green)}
.app-career .cr-sub{padding:16px 14px 5px;font:700 20px/1 var(--head);border-top:1px solid var(--line)}
/* roles and jobs */
.app-career .cr-roles{display:grid;grid-template-columns:repeat(4,1fr);background:var(--paper);border:2px solid var(--ink)}
.app-career .cr-roles button{display:grid;justify-items:center;align-content:center;gap:4px;padding:8px 2px 8px;min-height:78px;border-left:1px solid var(--ink);border-top:1px solid var(--ink);font-weight:600;font-size:14.5px;line-height:1.1;text-align:center;position:relative}
.app-career .cr-roles button:nth-child(4n+1){border-left:0}.app-career .cr-roles button:nth-child(-n+4){border-top:0}.app-career .cr-roles button[aria-pressed=true]{background:var(--hl);font-weight:700}
.app-career .cr-roles i{position:absolute;top:0;right:0;padding:2px 6px 3px;background:var(--ink);color:var(--paper);font:600 13px/1 var(--body)}
@media(min-width:700px){.app-career .cr-roles{grid-template-columns:repeat(8,1fr)}.app-career .cr-roles button{border-top:0;border-left:1px solid var(--ink)!important}.app-career .cr-roles button:first-child{border-left:0!important}}
.app-career .cr-role{padding:14px;display:grid;gap:10px}.app-career .cr-role h2{font-size:32px}.app-career .cr-role .btn{justify-self:start}.app-career .cr-yours{display:inline-flex;align-items:center;gap:6px;font-weight:700;color:var(--green)}
.app-career .cr-jobs{border-top:2px solid var(--ink)}
.app-career .cr-job{display:grid;grid-template-columns:54px minmax(0,1fr) auto;gap:4px 10px;width:100%;padding:11px 14px;min-height:64px;align-items:center;border-top:1px solid var(--line)}.app-career .cr-job:first-child{border-top:0}.app-career .cr-job:active{background:var(--hl)}
.app-career .cr-job time{font:700 20px/1 var(--head)}.app-career .cr-job b{display:block;line-height:1.22}.app-career .cr-job small{margin-top:2px}.app-career .cr-job.now{background:var(--hl)}.app-career .cr-job.now small{color:var(--ink)}.app-career .cr-job .go{font-weight:700;color:var(--blue)}.app-career .cr-job.now .go{color:var(--ink)}
.app-career .cr-job.lock b{color:var(--ink-2);font-weight:600}.app-career .cr-job.lock time,.app-career .cr-job .lk{color:var(--ink-3)}
.career-m .cr-lock{display:flex;gap:8px;align-items:center;font-weight:600}
.cr-stars{display:inline-flex;gap:1px;color:var(--ink-3)}.cr-stars .on{color:var(--ink)}.cr-stars .on svg{fill:var(--hl)}
.app-career .cr-own{margin:0;padding:0;list-style:none}.app-career .cr-own li{padding:9px 14px;border-top:1px solid var(--line);display:grid;grid-template-columns:22px minmax(0,1fr);gap:8px;line-height:1.35}.app-career .cr-own li:first-child{border-top:2px solid var(--ink)}
.app-career .cr-day{margin:0;padding:0;list-style:none;border-top:2px solid var(--ink)}.app-career .cr-day li{display:grid;grid-template-columns:54px minmax(0,1fr);gap:10px;padding:9px 14px;border-top:1px solid var(--line);line-height:1.35}.app-career .cr-day li:first-child{border-top:0}.app-career .cr-day time{font:700 20px/1.1 var(--head)}
.app-career .cr-slip{border-top:2px solid var(--ink);padding:11px 14px 13px;font-weight:600;color:var(--red)}
.app-career .cr-who{display:grid;grid-template-columns:52px minmax(0,1fr);gap:12px;align-items:center;padding:10px 14px;border-top:2px solid var(--ink)}.app-career .cr-who .f{width:52px;height:60px;border:1.5px solid var(--ink);background:var(--sheet);overflow:hidden}.app-career .cr-who .f svg{width:100%;height:100%;display:block}.app-career .cr-who b{display:block;line-height:1.25}
/* scores */
.app-career .cr-kpi{display:grid;grid-template-columns:92px minmax(0,1fr) 62px;gap:10px;width:100%;padding:10px 14px 9px;border-top:1px solid var(--line);align-items:center;min-height:88px}.app-career .cr-kpi:first-child{border-top:2px solid var(--ink)}.app-career .cr-kpi[aria-pressed=true]{background:var(--hl)}.app-career .cr-kpi[aria-pressed=true] small{color:var(--ink)}
.app-career .cr-kpi b{font:700 23px/1 var(--head);display:block}.app-career .cr-kpi .v{font:700 40px/.95 var(--head);text-align:right}.app-career .cr-kpi .v small{font:600 15px/1.2 var(--body)}.app-career .cr-kpi .up{color:var(--green)}.app-career .cr-kpi .dn{color:var(--red)}
.app-career .cr-kpi svg{display:block;width:100%;height:66px;overflow:visible}
.app-career .cr-rs{list-style:none;margin:0;padding:0;border-top:2px solid var(--ink)}.app-career .cr-rs li{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:10px;padding:9px 14px;border-top:1px solid var(--line);align-items:baseline;line-height:1.35}.app-career .cr-rs li:first-child{border-top:0}.app-career .cr-rs em{font:700 23px/1 var(--head);font-style:normal}.app-career .cr-rs .up{color:var(--green)}.app-career .cr-rs .dn{color:var(--red)}.app-career .cr-rs small{white-space:nowrap}
.app-career .cr-none{padding:14px;border-top:2px solid var(--ink);color:var(--ink-2);display:grid;gap:10px;justify-items:start}
/* learning */
.app-career .cr-kn{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 12px;width:100%;padding:10px 14px 12px;border-top:1px solid var(--line);min-height:62px;align-items:center}.app-career .cr-kn:first-child{border-top:2px solid var(--ink)}.app-career .cr-kn:active{background:var(--hl)}.app-career .cr-kn b{line-height:1.2}.app-career .cr-kn em{font:700 20px/1 var(--head);font-style:normal}.app-career .cr-kn u{grid-column:1/-1;height:10px;border:1.5px solid var(--ink);display:block;text-decoration:none;background:var(--paper)}.app-career .cr-kn u i{display:block;height:100%;background:var(--ink)}
.app-career .cr-top{display:grid;grid-template-columns:minmax(0,1fr) 22px;gap:10px;align-items:center;width:100%;padding:10px 14px;min-height:60px;border-top:1px solid var(--line)}.app-career .cr-top:first-child{border-top:2px solid var(--ink)}.app-career .cr-top:active{background:var(--hl)}.app-career .cr-top b{display:block;line-height:1.25;color:var(--blue)}
/* log */
.app-career .cr-date{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 12px;padding:12px 14px 10px;border-bottom:2px solid var(--ink)}
.app-career .cr-date span{font-size:15px;color:var(--ink-2)}
.app-career .cr-log{list-style:none;margin:0;padding:0;position:relative}.app-career .cr-log::before{content:'';position:absolute;left:68px;top:0;bottom:0;width:1.5px;background:var(--red)}
.app-career .cr-log li{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:10px 22px;padding:9px 14px 8px;border-bottom:1px solid var(--line);line-height:1.35;align-items:baseline}.app-career .cr-log li:last-child{border-bottom:0}.app-career .cr-log time{font:700 19px/1.1 var(--head)}.app-career .cr-log em{font:700 20px/1 var(--head);font-style:normal}.app-career .cr-log .job span{font-weight:700}.app-career .cr-log .rank span,.app-career .cr-log .badge span{font-weight:700;background:var(--hl);justify-self:start}.app-career .cr-log .incident{color:var(--red);font-weight:700}
.app-career .good{color:var(--green)}.app-career .poor{color:var(--red)}
@media(min-width:760px){.app-career .cr.two{grid-template-columns:minmax(0,1fr) minmax(0,1fr);padding:14px 14px 28px;gap:14px}.app-career .cr-col{display:grid;gap:14px;align-content:start}.app-career .cr-full{grid-column:1/-1}}
@media(max-width:759px){.app-career .cr-col{display:contents}}
.career-m .cr-giver{display:grid;grid-template-columns:58px minmax(0,1fr);gap:12px;align-items:center;margin:0 0 12px}.career-m .cr-giver .f{width:58px;height:68px;border:1.5px solid var(--ink);background:var(--sheet);overflow:hidden}.career-m .cr-giver .f svg{width:100%;height:100%;display:block}.career-m .cr-giver b{display:block;line-height:1.25}.career-m .cr-giver small{font-size:15px;color:var(--ink-2);display:block;line-height:1.3}
.career-m h3{font:700 21px/1.1 var(--head);margin:14px 0 4px}.career-m .cr-steps{margin:0;padding:0;list-style:none;border-top:1.5px solid var(--ink)}.career-m .cr-steps li{display:grid;grid-template-columns:24px minmax(0,1fr);gap:10px;padding:8px 0;border-bottom:1px solid var(--line);line-height:1.35;align-items:start}.career-m .cr-steps li.at{background:var(--hl);margin:0 -8px;padding-left:8px;padding-right:8px}.career-m .cr-steps .ico{margin-top:1px;color:var(--green)}.career-m .cr-steps b{font:700 20px/1.15 var(--head)}
.career-m .cr-sticker{display:block;width:150px;height:150px;margin:0 auto 8px}.career-m .cr-body p{margin:0 0 10px}.career-m .cr-body ul,.career-m .cr-body ol{margin:0 0 10px;padding-left:22px}.career-m .cr-body li{margin:3px 0}
`;
