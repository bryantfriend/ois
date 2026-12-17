const shapes={
 P:'M31 76Q32 60 41 50C23 37 33 18 50 18S77 37 59 50Q68 60 69 76Z',
 R:'M27 77L31 42L22 35V13H34V24H44V13H56V24H66V13H78V35L69 42L73 77Z M31 42H69M22 35H78',
 B:'M24 77Q44 66 32 55C10 35 48 14 50 14S90 35 68 55Q56 66 76 77Z M33 56H67M34 64H66M60 22L47 40',
 N:'M21 78Q22 63 44 51L50 40L28 52L21 59L11 52L17 38L32 23L29 10L42 16L50 9L53 16Q82 21 81 78Z M53 17Q71 32 68 50Q67 64 74 76',
 K:'M28 77L26 60C-5 25 28 21 45 37Q33 14 50 19Q67 14 55 37C72 21 105 25 74 60L72 77Z M26 60Q50 53 74 60M27 68Q50 61 73 68M50 19V5M42 11H58M45 37L50 55L55 37',
 Q:'M27 77L24 58L10 25L34 44L29 18L45 41L50 12L55 41L71 18L66 44L90 25L76 58L73 77Z M24 58Q50 51 76 58M26 67Q50 60 74 67'
};
function piece(type,white,id){
 const ink='#191b1e',light=white?ink:'#eceee7',g='g'+id;
 const disc=type==='D'||type==='C';
 return `<svg viewBox="0 0 100 100" aria-hidden="true">
 <defs><linearGradient id="${g}" x2=".4" y2="1"><stop stop-color="${white?'#fff':'#626569'}"/><stop offset=".52" stop-color="${white?'#fffef9':'#34373c'}"/><stop offset="1" stop-color="${white?'#d8d6cc':'#232529'}"/></linearGradient></defs>
 <ellipse cx="50" cy="${disc?81:88}" rx="36" ry="7" fill="#17221244"/>
 <g stroke="${ink}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round" fill="url(#${g})">
 ${disc?`<path d="M11 46V56a39 33 0 0 0 78 0V46" fill="${white?'#bbb9ad':'#27282b'}"/>
 <ellipse cx="50" cy="45" rx="39" ry="33"/>
 <ellipse cx="50" cy="45" rx="29" ry="24" stroke-width="3"/>
 <ellipse cx="50" cy="47" rx="26" ry="21" stroke="white" opacity=".28" fill="none" stroke-width="2"/>
 <path d="M19 34Q44 1 79 29" fill="none" stroke="white" opacity=".5" stroke-width="2"/>
 ${type==='C'?'<path fill="#ffcc44" d="M30 34L41 43L50 29L59 43L70 34L65 57H35Z"/>':''}`:
 `<path d="${shapes[type]}"/>
 ${type==='Q'?[[10,24],[29,17],[50,11],[71,17],[90,24]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5"/>`).join(''):''}
 ${type==='N'?`<path stroke="${light}" d="M32 33l5 -2M21 47l1 -1"/>`:''}
 <path d="M19 88L22 80Q23 75 30 75H70Q77 75 78 80L81 88Z"/>
 <path d="M29 81H70" stroke="white" opacity=".42" stroke-width="2"/>`}
 </g></svg>`;
}
