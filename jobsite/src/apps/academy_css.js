// Academy looks: a drawing set on the table. Sheets with numbers, ruled lists, redline ticks, highlighter for the current thing.
export const CSS = `
.app-academy{background:var(--sheet);position:relative}
.app-academy button,.academy-m button{text-align:left}.app-academy h2,.app-academy h3,.academy-m h3{font-family:var(--head);font-weight:700;margin:0;line-height:1.05;text-wrap:balance}.app-academy p,.academy-m p{margin:0;text-wrap:pretty}
.app-academy .btn,.academy-m .btn{text-align:center}
.app-academy .ac-nav{display:flex;background:var(--paper);border-bottom:2px solid var(--ink);position:sticky;top:0;z-index:5}
.app-academy .ac-nav button{flex:1 1 auto;min-height:48px;padding:0 4px;font-weight:600;color:var(--ink-2);text-align:center;font-size:15.5px;white-space:nowrap}.app-academy .ac-nav button[aria-selected=true]{background:var(--hl);color:var(--ink);font-weight:700}
.app-academy .ac{max-width:1180px;margin:0 auto;padding:14px 12px 40px;display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}
.app-academy .ac.read{max-width:800px}
.app-academy .ac-col{display:grid;gap:14px;align-content:start;grid-template-columns:minmax(0,1fr)}
.app-academy .ac-s{background:var(--paper);border:2px solid var(--ink)}
.app-academy .ac-s>header{display:flex;justify-content:space-between;align-items:baseline;gap:4px 14px;padding:12px 14px 9px}.app-academy .ac-s>header h2{font-size:25px}.app-academy .ac-s>header span{font-size:15px;color:var(--ink-2);text-align:right;line-height:1.25}
.app-academy .ac-pad{padding:0 14px 14px}

/* search, on a ruled line like every form on site */
.app-academy .ac-find{position:relative}.app-academy .ac-find input{width:100%;min-height:50px;border:2px solid var(--ink);border-bottom-width:4px;border-radius:0;background:var(--paper);font:600 17px/1.2 var(--body);padding:8px 48px 8px 46px;appearance:none;-webkit-user-select:text;user-select:text;color:var(--ink)}.app-academy .ac-find input::placeholder{color:var(--ink-2);font-weight:500}.app-academy .ac-find input:focus{outline:0;background:#fffde0;border-color:var(--blue)}.app-academy .ac-find input::-webkit-search-cancel-button{display:none}
.app-academy .ac-find>.ico{position:absolute;left:13px;top:13px;pointer-events:none}.app-academy .ac-find .icon-btn{position:absolute;right:3px;top:3px}
.app-academy .ac-try{display:flex;flex-wrap:wrap;gap:2px 16px;margin-top:4px}.app-academy .ac-try button{min-height:44px;color:var(--blue);font-weight:600;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}

/* the review card */
.app-academy .ac-hero{background:var(--hl);border:2px solid var(--ink);padding:14px 16px 16px;display:grid;gap:10px;grid-template-columns:minmax(0,1fr)}
.app-academy .ac-hero h2{font-size:38px;line-height:.95}.app-academy .ac-hero p{font-size:17px;line-height:1.35;font-weight:500}.app-academy .ac-hero .btn{min-height:52px;font-size:18px;justify-self:stretch}
.app-academy .ac-ticks{display:flex;gap:4px}.app-academy .ac-ticks i{flex:1;height:11px;border:2px solid var(--ink);background:var(--paper);max-width:60px}.app-academy .ac-ticks i.y{background:var(--green)}.app-academy .ac-ticks i.n{background:var(--red)}.app-academy .ac-ticks i.c{background:var(--hl)}.app-academy .ac-hero .ac-ticks i.y{background:var(--ink)}

/* rows: sheet number, title, how well you know it */
.app-academy .ac-row{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;min-height:58px;padding:9px 14px;border-top:1px solid var(--line)}.app-academy .ac-row:active{background:var(--hl)}.app-academy .ac-row>em{font:700 17px/1 var(--head);font-style:normal;color:var(--ink-2);white-space:nowrap}
.app-academy .ac-row b{display:block;line-height:1.25}.app-academy .ac-row small{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:14.5px;line-height:1.32;color:var(--ink-2);margin-top:1px}
.has-mouse .app-academy .ac-row:hover{background:#fffbd1}
.app-academy .ac-lv{display:grid;grid-template-columns:repeat(2,9px);gap:2px}.app-academy .ac-lv i{width:9px;height:9px;border:1.5px solid var(--ink-3)}.app-academy .ac-lv i.on{background:var(--ink);border-color:var(--ink)}.app-academy .ac-lv.l4 i.on{background:var(--green);border-color:var(--green)}
.app-academy .ac-sub{font:700 19px/1.1 var(--head);padding:14px 14px 7px;border-top:2px solid var(--ink)}
.app-academy .ac-shelf{grid-template-columns:34px minmax(0,1fr) auto}.app-academy .ac-shelf>span:last-child{font:700 18px/1 var(--head);white-space:nowrap;font-variant-numeric:tabular-nums;text-align:right}.app-academy .ac-shelf u{display:block;width:62px;height:6px;border:1.5px solid var(--ink);margin-top:5px;text-decoration:none}.app-academy .ac-shelf u i{display:block;height:100%;background:var(--ink)}

/* learning path */
.app-academy .ac-units{list-style:none;margin:0;padding:0}.app-academy .ac-units>li{border-top:1px solid var(--line)}.app-academy .ac-units>li:first-child{border-top:2px solid var(--ink)}
.app-academy .ac-unit{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;min-height:60px;padding:8px 14px}.app-academy .ac-unit>em{font:700 30px/1 var(--head);font-style:normal;text-align:center}.app-academy .ac-unit b{display:block;line-height:1.2}.app-academy .ac-unit small{font-size:14.5px;line-height:1.3;color:var(--ink-2);display:block}
.app-academy .on>.ac-unit{background:var(--hl)}.app-academy .on>.ac-unit small{color:var(--ink)}.app-academy .ac-unit .ok{color:var(--green)}
.app-academy .ac-unit-b .ac-row{padding-left:14px}.app-academy .ac-unit-b .btn{margin:10px 14px 14px;width:calc(100% - 28px)}

/* a sheet: one topic */
.app-academy .ui-tb h2{font-size:32px;line-height:.98}.app-academy .ui-tb-t p{font-size:17px;line-height:1.38;color:var(--ink);margin-top:7px}.app-academy .ui-tb-n b{font-size:26px}
.app-academy .ac-act{display:grid;grid-template-columns:1fr 1fr;gap:8px}.app-academy .ac-act .btn{padding:10px 10px}.app-academy .ac-act .btn:first-child:nth-last-child(odd){grid-column:1/-1}.app-academy .ac-act .btn-plain{background:var(--paper);box-shadow:inset 0 0 0 2px var(--ink)}.app-academy .ac-act .btn-plain:active{background:var(--hl)}
.app-academy .ac-body{background:var(--paper);border:2px solid var(--ink);padding:4px 16px 18px}
.app-academy .ac-body h3{font-size:22px;margin:20px 0 6px}.app-academy .ac-body p{line-height:1.5}.app-academy .ac-body p+p{margin-top:8px}
.app-academy .ac-body ul,.app-academy .ac-body ol,.academy-m ul{margin:0;padding:0;list-style:none;display:grid;gap:7px}
.app-academy .ac-body li{padding-left:26px;position:relative;line-height:1.45}.app-academy .ac-body ul li::before{content:'';position:absolute;left:4px;top:.68em;width:12px;border-top:2px solid var(--ink)}
.app-academy .ac-body ol{counter-reset:s}.app-academy .ac-body ol li{counter-increment:s;padding-left:34px;min-height:26px}.app-academy .ac-body ol li::before{content:counter(s);position:absolute;left:0;top:0;width:23px;height:23px;border:1.6px solid var(--ink);border-radius:50%;text-align:center;font:700 14px/20px var(--body)}
.app-academy .ac-tw{overflow-x:auto;margin:0 -4px}.app-academy .ac-t{border-collapse:collapse;width:100%;font-size:15.5px;line-height:1.38}.app-academy .ac-t th,.app-academy .ac-t td{text-align:left;vertical-align:top;padding:8px 10px 8px 4px;border-bottom:1px solid var(--line)}.app-academy .ac-t th{font-weight:700;border-bottom:2px solid var(--ink);line-height:1.2}.app-academy .ac-t td:first-child{font-weight:600}.app-academy .ac-t.k td:first-child{width:34%}
.app-academy .ac-term,.academy-m .ac-term{display:inline;color:inherit;font:inherit;border-bottom:2px dotted var(--blue);padding:3px 0 1px;line-height:inherit}.app-academy .ac-term:active,.academy-m .ac-term:active{background:var(--hl)}
.app-academy .ac-watch{border:2px solid var(--red);background:var(--paper);padding:14px 16px 16px}.app-academy .ac-watch h3{font-size:22px;color:var(--red);margin-bottom:8px}.app-academy .ac-watch ul{margin:0;padding:0;list-style:none;display:grid;gap:7px}.app-academy .ac-watch li{padding-left:28px;position:relative;line-height:1.4}.app-academy .ac-watch li::before{content:'';position:absolute;left:4px;top:.3em;width:7px;height:13px;border:solid var(--red);border-width:0 2.500px 2.500px 0;transform:rotate(38deg)}
.app-academy .ac-dg>header{padding:0 2px 8px}.app-academy .ac-dg>header h2{font-size:25px}.app-academy .ac-dg>header p{line-height:1.4;margin-top:4px;color:var(--ink-2)}
.app-academy .dgm{border-width:2px}
.app-academy .ac-end{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:4px 2px}.app-academy .ac-end p{color:var(--ink-2);font-size:15px;line-height:1.35}

/* questions */
.app-academy .ac-q{background:var(--paper);border:2px solid var(--ink);padding:14px 16px 16px;display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
.app-academy .ac-q h2{font:600 21px/1.32 var(--body);white-space:pre-line;text-wrap:pretty}.app-academy .ac-q .k{font-size:15px;color:var(--ink-2);font-weight:600}
.app-academy .ac-opts{display:grid;gap:8px}.app-academy .ac-opt{display:grid;grid-template-columns:26px minmax(0,1fr);gap:10px;align-items:center;border:2px solid var(--ink);border-radius:5px;padding:10px 12px;min-height:54px;background:var(--paper);line-height:1.35;font-weight:500;width:100%}.app-academy .ac-opt>i{width:24px;height:24px;border:2px solid var(--ink);border-radius:50%;display:grid;place-items:center;font-style:normal}
.app-academy .ac-opt:active{background:var(--hl)}.app-academy .ac-opt.y{border-color:var(--green);box-shadow:inset 0 0 0 1px var(--green)}.app-academy .ac-opt.y>i{background:var(--green);border-color:var(--green);color:#fff}.app-academy .ac-opt.n{border-color:var(--red)}.app-academy .ac-opt.n>i{background:var(--red);border-color:var(--red);color:#fff}.app-academy .ac-opt.z{color:var(--ink-2);border-color:var(--line)}.app-academy .ac-opt.z>i{border-color:var(--ink-3)}
.has-mouse .app-academy .ac-opt:not(:disabled):hover{background:#fff9c4}
.app-academy .ac-why{border-top:2px solid var(--ink);padding-top:11px;line-height:1.45}.app-academy .ac-why b{display:block;font:700 23px/1.1 var(--head);margin-bottom:4px}.app-academy .ac-why.y b{color:var(--green)}.app-academy .ac-why.n b{color:var(--red)}
.app-academy .ac-go{display:flex;gap:8px;flex-wrap:wrap}.app-academy .ac-go .btn{flex:1 1 auto;min-height:50px}
.app-academy .ac-res{display:grid;gap:12px;justify-items:start}.app-academy .ac-res .big{font:700 64px/.9 var(--head)}

/* how a hospital gets built */
.app-academy .ac-build{padding:0;gap:0;max-width:none}.app-academy .ac-art{background:var(--paper);border-bottom:2px solid var(--ink);position:sticky;top:48px;z-index:3}.app-academy .ac-art svg{display:block;width:100%;max-width:520px;margin:0 auto;height:auto;font-family:var(--body)}
.app-academy .ac-strip{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;border-top:1.5px solid var(--ink)}.app-academy .ac-strip button{height:44px;display:grid;place-items:center;font:700 16px/1 var(--head);border-right:1px solid var(--line);position:relative;color:var(--ink-2);text-align:center}.app-academy .ac-strip button:last-child{border-right:0}.app-academy .ac-strip .d{color:var(--green)}.app-academy .ac-strip .t::after{content:'';position:absolute;left:3px;right:3px;bottom:4px;height:3px;background:var(--red)}.app-academy .ac-strip [aria-current]{background:var(--hl);color:var(--ink)}
.app-academy .ac-stage{padding:16px 16px 34px;display:grid;gap:16px;max-width:760px;margin:0 auto;width:100%;grid-template-columns:minmax(0,1fr)}
.app-academy .ac-stage>header h2{font-size:38px;line-height:.95}.app-academy .ac-stage>header p{margin-top:6px;font-weight:600;line-height:1.3}.app-academy .ac-stage>header p.late{color:var(--red)}.app-academy .ac-stage h3{font-size:22px;margin-bottom:4px}.app-academy .ac-stage>section>p{line-height:1.5}
.app-academy .ac-you{background:var(--paper);border:2px solid var(--ink);padding:12px 14px}.app-academy .ac-trap h3{color:var(--red)}
.app-academy .ac-gate{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}.app-academy .ac-gate li{padding:9px 0 9px 32px;border-bottom:1px solid var(--line);position:relative;line-height:1.35}.app-academy .ac-gate li::before{content:'';position:absolute;left:2px;top:10px;width:17px;height:17px;border:2px solid var(--ink)}
.app-academy .ac-links{display:grid;border:2px solid var(--ink);background:var(--paper)}.app-academy .ac-links .ac-row:first-child{border-top:0}

/* diagrams */
.app-academy .ac-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:1.5px solid var(--ink);overflow:hidden}.app-academy .ac-thumb{padding:9px 10px 10px;display:grid;gap:7px;align-content:space-between;border-right:1px solid var(--ink);border-bottom:1px solid var(--ink);margin:0 -1px -1px 0;width:100%}.app-academy .ac-thumb:active{background:var(--hl)}.app-academy .ac-thumb>span:first-child{height:112px;overflow:hidden;pointer-events:none;display:block}.app-academy .ac-thumb svg{width:100%;height:100%;display:block;font-family:var(--body)}.app-academy .ac-thumb .hd{font-family:var(--head)}.app-academy .ac-thumb b{line-height:1.2;font-size:15.5px;display:flex;gap:6px;justify-content:space-between;align-items:end}.app-academy .ac-thumb b .ico{color:var(--green)}

/* words */
.app-academy .ac-w{display:block;width:100%;padding:10px 14px;border-top:1px solid var(--line);min-height:48px;content-visibility:auto;contain-intrinsic-size:auto 48px}.app-academy .ac-w b{font-weight:700}.app-academy .ac-w span{color:var(--ink-2);font-size:15px}.app-academy .ac-w p{margin-top:3px;line-height:1.42}.app-academy .ac-w.open{background:#fffde0}.app-academy .ac-w a{color:var(--blue);font-weight:600;text-decoration:underline;text-underline-offset:3px;display:inline-block;padding:10px 12px 4px 0}
.app-academy .ac-az{display:flex;flex-wrap:wrap;border-top:1px solid var(--line)}.app-academy .ac-az button{width:44px;height:44px;text-align:center;font:700 19px/1 var(--head)}.app-academy .ac-az button:active{background:var(--hl)}.app-academy .ac-az button:disabled{color:#b9bec1}
.app-academy .ac-sel{width:100%;min-height:46px;border:2px solid var(--ink);border-radius:0;background:var(--paper) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2315181a' stroke-width='2.5'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") right 8px center/22px no-repeat;font:600 17px/1.2 var(--body);padding:8px 36px 8px 12px;appearance:none;color:var(--ink)}
.app-academy mark{background:var(--hl);color:inherit}
.academy-m .def{font-size:18px;line-height:1.45}.academy-m .also{color:var(--ink-2);margin-top:10px}

@media (min-width:760px){
 .app-academy .ac{padding:18px 18px 44px}.app-academy .ac.two{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);align-items:start;gap:18px}.app-academy .ac.two>.wide{grid-column:1/-1}.app-academy .ac.two.finding{grid-template-columns:minmax(0,1fr)}
 .app-academy .ac-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.app-academy .ac-nav button{padding:0 14px}
 .app-academy .ac-act{grid-template-columns:repeat(3,1fr)}.app-academy .ac-act .btn:first-child:nth-last-child(odd){grid-column:auto}
}
@media (orientation:landscape) and (min-width:760px){
 .app-academy .ac-build{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);max-width:1240px;margin:0 auto;align-items:start}.app-academy .ac-art{border:2px solid var(--ink);margin:14px 0 14px 14px}.app-academy .ac-art svg{max-width:none}.app-academy .ac-stage{margin:0}
}
@media (orientation:landscape) and (max-height:480px){.app-tools .ac-nav{display:flex;margin:-4px 0}.app-tools .ac-nav button{min-height:52px;padding:0 13px;font-weight:600;color:var(--ink-2)}.app-tools .ac-nav button[aria-selected=true]{background:var(--hl);color:var(--ink);font-weight:700}.app-academy .ac.ac-build,.app-academy .ac-build{padding:0 16px 0 0}.app-academy .ac-art{top:0;margin:0;border-width:0 2px 0 0;height:calc(100vh - 54px);display:flex;flex-direction:column;justify-content:center}.app-academy .ac-art svg{flex:1;min-height:0}.app-academy .ac-hero h2{font-size:32px}}
@media (min-width:1100px) and (min-height:600px){.app-academy .ac-stage>header h2{font-size:46px}.app-academy .ac-strip button{height:48px}}`;
