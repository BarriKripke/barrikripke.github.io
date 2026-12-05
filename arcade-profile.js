'use strict';
(() => {
  const $ = id => document.getElementById(id);
  if (!$('passport-stats') || !window.Arcade) return;
  const names = {
    memory: 'Лаборатория памяти', snake: 'Неоновая змейка', '2048': '2048',
    'tic-tac-toe': 'Крестики-нолики', arkanoid: 'Арканоид', racing: 'Неоновые гонки',
    'space-shooter': 'Космический защитник', 'dragon-mini': 'DragonRunner Mini', 'bubble-pop': 'Ловец пузырей', 'signal-code': 'Кодовый сигнал', 'match3': 'Кристальная лаборатория'
  };
  const badgeDefinitions = [
    {label:'Первый шаг', detail:'Начать любую игру', test:p=>p.plays>=1},
    {label:'Первая победа', detail:'Победить хотя бы раз', test:p=>p.wins>=1},
    {label:'Любопытный', detail:'Попробовать 4 разные игры', test:p=>p.opened>=4},
    {label:'Исследователь', detail:'Попробовать все 11 игр', test:p=>p.opened>=11},
    {label:'Турнирный игрок', detail:'Завершить 5 раундов', test:p=>p.completed>=5},
    {label:'Мастер памяти', detail:'Трижды собрать все пары', test:p=>p.games.memory?.wins>=3},
    {label:'Драконий путь', detail:'Пройти DragonRunner Mini', test:p=>p.games['dragon-mini']?.wins>=1},
    {label:'2048', detail:'Собрать плитку 2048', test:p=>p.games['2048']?.wins>=1},
    {label:'Повелитель пузырей', detail:'Набрать 100 очков в Ловце пузырей', test:p=>(p.games['bubble-pop']?.best||0)>=100},
    {label:'Мастер кристаллов', detail:'Пройти все три уровня игры «Три в ряд»', test:p=>p.games.match3?.wins>=1},
    {label:'Мастер сигналов', detail:'Пройти 3 уровня Кодового сигнала', test:p=>(p.games['signal-code']?.best||0)>=3}
  ];
  const getBest = game => {
    const prog = Arcade.progress()[game] || {};
    switch(game) {
      case 'memory': {
        let values = [];
        for (const theme of ['fruit','car','home']) for (const level of [6,8,12,15]) {
          const v = Number(Arcade.get('memory.'+theme+'.'+level,0));
          if (v>0) values.push({moves:v,level});
        }
        if (!values.length) return 'Рекорд: пока нет';
        values.sort((a,b)=>b.level-a.level||a.moves-b.moves);
        return `Рекорд: ${values[0].level} пар за ${values[0].moves} ход.`;
      }
      case 'snake': {
        let best=0;
        for (const speed of [160,110,75]) for(const suffix of ['', '.wrap']) best=Math.max(best,Number(Arcade.get('snake.'+speed+suffix,0))||0);
        return best?`Рекорд: ${best} очков`:'Рекорд: пока нет';
      }
      case '2048': {
        const v=Number(Arcade.get('2048',0));return v?`Рекорд: ${v} очков`:'Рекорд: пока нет';
      }
      case 'tic-tac-toe': {
        let w=0;for(const m of ['easy','hard','two'])w+=Number(Arcade.get('tic.scores.'+m,{}).X)||0;
        return w?`Побед крестиков: ${w}`:'Рекорд: пока нет';
      }
      default: {
        const v = Math.max(Number(prog.best)||0, Number(Arcade.get(game+'.best',0))||0);
        return v?`Рекорд: ${v} очков`:'Рекорд: пока нет';
      }
    }
  };
  function stats(){
    const games=Arcade.progress(), values=Object.values(games);
    const p={games,opened:Object.keys(games).filter(k=>games[k].plays>0).length,
      plays:values.reduce((s,v)=>s+(v.plays||0),0),
      wins:values.reduce((s,v)=>s+(v.wins||0),0),
      completed:values.reduce((s,v)=>s+(v.completed||0),0)};
    p.badges=badgeDefinitions.filter(b=>b.test(p));
    const items=[['Запусков игр',p.plays],['Попробовано игр',p.opened+' / 11'],['Побед',p.wins],['Достижений',p.badges.length+' / '+badgeDefinitions.length]];
    const container=$('passport-stats'); container.replaceChildren();
    for (const [label,value] of items) {
      const box=document.createElement('div');box.className='passport-stat';
      const strong=document.createElement('strong');strong.textContent=value;
      const span=document.createElement('span');span.textContent=label;box.append(strong,span);container.append(box);
    }
    const achievements=$('passport-achievements');achievements.replaceChildren();
    for (const b of badgeDefinitions) {
      const unlocked=b.test(p), el=document.createElement('div');el.className='passport-badge'+(unlocked?' unlocked':' locked');
      const icon=document.createElement('span');icon.className='badge-icon';icon.textContent=unlocked?'✦':'◇';icon.setAttribute('aria-hidden','true');
      const copy=document.createElement('span');const title=document.createElement('strong');title.textContent=b.label;
      const detail=document.createElement('small');detail.textContent=b.detail;
      copy.append(title,detail);el.append(icon,copy);achievements.append(el);
    }
    for(const k of Object.keys(names)){
      const tile=document.querySelector('[data-game="'+k+'"]');if(tile){
        tile.querySelector('.game-best').textContent=getBest(k);
        const record=games[k];
        let count=tile.querySelector('.game-plays');if(!count){count=document.createElement('span');count.className='game-plays';tile.querySelector('.cardbody').insertBefore(count,tile.querySelector('a.btn'))}
        count.textContent=record?.plays?`Запусков: ${record.plays}`:'Учёт запусков — с V10';
      }
    }
    return p;
  }
  document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
    const selected=button.dataset.filter;let visible=0;
    document.querySelectorAll('[data-filter]').forEach(b=>{const on=b===button;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
    document.querySelectorAll('.game-tile').forEach(tile=>{let show=selected==='all'||tile.dataset.category===selected;tile.hidden=!show;if(show)visible++});
    document.querySelector('.filter-empty').hidden=visible!==0;
  }));
  $('passport-reset').addEventListener('click',()=>{
    if (!confirm('Удалить все рекорды, достижения и сохранённую партию 2048 на этом устройстве? Это действие нельзя отменить.'))return;
    try{for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key?.startsWith('kripke.arcade.'))localStorage.removeItem(key)}}catch{}
    stats();
  });
  stats();
})();
