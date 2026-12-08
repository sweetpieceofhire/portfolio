const $=s=>document.querySelector(s);
$('#why .why-image img')?.addEventListener('contextmenu',event=>event.preventDefault());
// Show saved or draft text whenever it differs from the approved static artwork.
document.querySelectorAll('headline-line').forEach(line=>{
  const copy=line.querySelector('headline-copy');
  const approved=copy.textContent;
  new MutationObserver(()=>{
    line.toggleAttribute('data-vector-match',copy.textContent===approved);
  }).observe(copy,{childList:true,characterData:true,subtree:true});
});

// Match both headline lines to the reference proportions after text edits or resizing.
const heroStage=$('.hero-stage');
const mobileHero=matchMedia('(width <= 1023px)');
function fitHeroTitle(){
  heroStage.querySelectorAll('.hero-title-ink,.hero-stamp>edit-text').forEach(ink=>{
    if(ink.querySelector(mobileHero.matches?'.mobile-headline-vector img':'.headline-vector')?.offsetWidth){
      ink.style.setProperty('--hero-text-scale','1');
      return;
    }
    const previous=Number(ink.style.getPropertyValue('--hero-text-scale'))||1;
    const range=document.createRange();
    range.selectNodeContents(ink);
    const width=range.getBoundingClientRect().width/previous;
    const target=mobileHero.matches&&ink.classList.contains('hero-title-ink')?ink.parentElement.clientWidth:ink.clientWidth;
    if(width)ink.style.setProperty('--hero-text-scale',String(target/width));
  });
}
new ResizeObserver(fitHeroTitle).observe(heroStage);
new MutationObserver(fitHeroTitle).observe($('#hello'),{childList:true,characterData:true,subtree:true});
document.fonts?.ready.then(fitHeroTitle);
fitHeroTitle();
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const pop=$('#pop');
const pinButton=$('#pop-pin');
const hoverPointer=matchMedia('(hover: hover) and (pointer: fine)');
let pointerInside=false,keyboardFocus=false;
function setPopped(active){
  if(pop.classList.contains('popped')===active)return;
  pop.classList.toggle('popped',active);
  pop.setAttribute('aria-pressed',String(active));
  pinButton.setAttribute('aria-pressed',String(active));
  pinButton.setAttribute('aria-label',active?'Вернуть шарики':'Лопнуть шарики и открыть резюме');
  if(!active){$('#confetti').replaceChildren();return;}
  if(reduceMotion)return;
  for(let i=0;i<45;i++){
    const piece=document.createElement('i');
    piece.style.background=['#ff653d','#fa38a1','#6b55ed','#ffcb14','#8bd6db'][i%5];
    piece.style.setProperty('--x',`${(Math.random()-.5)*650}px`);
    piece.style.setProperty('--y',`${(Math.random()-.6)*650}px`);
    piece.style.setProperty('--r',`${Math.random()*900}deg`);
    $('#confetti').append(piece);setTimeout(()=>piece.remove(),1100);
  }
}
pinButton.addEventListener('click',()=>setPopped(!pop.classList.contains('popped')));
pop.addEventListener('pointerenter',event=>{
  if(event.pointerType!=='mouse'||!hoverPointer.matches)return;
  pointerInside=true;setPopped(true);
});
pop.addEventListener('pointerleave',event=>{
  if(event.pointerType!=='mouse')return;
  pointerInside=false;if(!keyboardFocus)setPopped(false);
});
pop.addEventListener('focus',()=>{
  keyboardFocus=pop.matches(':focus-visible');if(keyboardFocus)setPopped(true);
});
pop.addEventListener('blur',()=>{keyboardFocus=false;if(!pointerInside)setPopped(false);});
pop.addEventListener('click',event=>{
  if(hoverPointer.matches&&event.pointerType==='mouse')return;
  setPopped(!pop.classList.contains('popped'));
});
pop.addEventListener('keydown',event=>{
  if(event.key==='Escape'){keyboardFocus=false;setPopped(false);}
});
function closeOnBackdrop(dialog){
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();
  });
}

function initCases(){
const cases={"crm":{"category":"01 / CRM · AI · ПРОЦЕССЫ","title":"CRM","summary":"CRM, которая помогает продавать, а не просто контролирует продажи. Пока менеджер общается с клиентом, система фиксирует договоренности, подсказывает в реальном времени и помогает вести карточки лидов.","blocks":[["Зачем?","Услышать нужную боль, грамотно отработать возражения, перестать бояться продаж"],["Что в интерфейсе","Расшифровка диалога и подсказки, структурирование сплошного текста, поиск контактов через бота."]],"images":[["crm-call.png","Расшифровка разговора и подсказки для менеджера. Концепт интерфейса."],["crm-card.png","Из заметок о клиенте в структурированную карточку. Концепт интерфейса."],["crm-bot.png","Поиск контактов через бота. Концепт интерфейса."]]},"parser":{"category":"02 / ПАРСИНГ · БОТЫ · СБОР ДАННЫХ","title":"ЛИДГЕН","summary":"","blocks":[]},"analytics":{"category":"03 / ТАБЛИЦЫ · ДАШБОРДЫ · АНАЛИТИКА","title":"ТАБЛИЦЫ","summary":"Отчеты и дашборды, в которых видно, что происходит с показателями и на что обратить внимание.","blocks":[["Задача","Собрать данные в одном месте и сделать показатели удобными для сравнения по периодам."],["Примеры","Таблицы с разбивкой по месяцам, сводные диаграммы, динамика выручки и рекламные показатели."]],"images":[["sheets-overview.jpg","Сводная таблица и диаграммы по показателям за период."],["sheets-year.jpg","Годовой обзор с детализацией по месяцам."],["dashboard.png","Дашборд: выручка, рекламные показатели и динамика."],["analytics.png","Детализация показателей по направлениям и периодам."]]},"cpq":{"category":"04 / CPQ · ПРОЦЕССЫ · АВТОМАТИЗАЦИЯ","title":"АВТО КП","summary":"Проектирование CPQ-системы для промышленного B2B: от анализа существующего процесса и формализации бизнес-правил до целевой архитектуры и демонстрационного калькулятора.","blocks":[],"images":[]}};
const crmSections=[
  {id:'current-call',title:'Текущий звонок',description:'Диалог в реальном времени, автоматическая расшифровка и подсказки по возражениям.',size:[3200,2640]},
  {id:'call-summary',title:'Итоги звонка',description:'Договорённости, задачи и рекомендации для следующего контакта.',size:[3200,2752]},
  {id:'lead-entry',title:'Добавление лида',description:'CRM распределяет данные из свободного текста по полям карточки лида.',size:[3200,2400]},
  {id:'knowledge-base',title:'База знаний',description:'Ответы и рекомендации со ссылками на загруженные документы компании.',size:[3200,2408]}
];
const crmColumns=[
  ['does','...она разбирается с рутиной','Заполняет карточки, ведет календарь, структурирует базу знаний и создает новых лидов.'],
  ['suggests','...и помогает тебе продавать','Замечает боли клиента, подсказывает ответы на возражения, помогает подобрать продукт и дает обратную связь.']
];
const crmScenarios=[
  ['supplier','«У нас уже есть поставщик.»','Подскажет, как отработать возражение.'],
  ['requests','«Мы постоянно теряем заявки.»','Заметит боль клиента и подскажет подходящий продукт.'],
  ['consultation','«А расскажите подробнее, как это работает...»','Поможет не превратить продажу в бесплатную консультацию.']
];
const posterFolders={crm:'crm-popup',parser:'leadgen-popup',analytics:'tables-popup',cpq:'cpq-popup'};
const caseDialog=$('#case-dialog');
const category=$('#dialog-category'),title=$('#dialog-title'),summary=$('#dialog-summary');
const description=$('#dialog-description'),gallery=$('#gallery');
if(!caseDialog||!category||!title||!summary||!description||!gallery)return;
const imageDialog=$('#image-dialog'),fullImage=$('#full-image');
const closeCaseButton=$('#case-dialog .close-dialog');
let caseTrigger;

function posterText(id,tag,text,key){
  const node=document.createElement(tag);
  node.textContent=text;
  node.dataset.editId='case.'+id+'.presentation.'+key;
  return node;
}

function posterImage(id,file,width,height,alt=''){
  const img=document.createElement('img');
  Object.assign(img,{src:'/portfolio/assets/'+posterFolders[id]+'/'+file,width,height,alt,loading:'lazy',decoding:'async'});
  return img;
}

function posterNote(id,[chibi,width,height,extension='webp'],text,key){
  const note=document.createElement('div');
  note.className='crm-note';
  const bubble=document.createElement('div');
  bubble.className='crm-note-window';
  bubble.append(posterText(id,'p',text,key));
  note.append(posterImage(id,'chibi-'+chibi+'.'+extension,width,height),bubble);
  return note;
}

function posterVideo(id,label,poster='demo-poster.webp'){
  const video=document.createElement('video');
  video.className='crm-feature-shot case-video';
  video.controls=true;video.playsInline=true;video.preload='none';
  video.poster='/portfolio/assets/'+posterFolders[id]+'/'+poster;
  video.src='/portfolio/assets/'+posterFolders[id]+'/demo.mp4';
  video.setAttribute('aria-label',label);
  return video;
}

function crmGallery(){
  const text=(tag,value,key)=>posterText('crm',tag,value,key);
  const overview=document.createElement('section');
  overview.className='crm-overview';
  overview.append(text('h3','Пока ты общаешься с клиентом...','overview.heading'));
  for(const [id,heading,body] of crmColumns){
    const column=document.createElement('section');
    column.append(text('h4',heading,id+'.heading'),text('p',body,id+'.body'));
    overview.append(column);
  }

  const examples=document.createElement('section');
  examples.className='crm-examples';
  const speakers=document.createElement('div');
  speakers.className='crm-dialog-speakers';
  speakers.append(text('span','Клиент','examples.client'),text('span','CRM','examples.crm'));
  const pairs=document.createElement('ul');
  for(const [id,situation,help] of crmScenarios){
    const row=document.createElement('li');
    row.append(text('p',situation,'examples.'+id+'.situation'),text('p',help,'examples.'+id+'.help'));
    pairs.append(row);
  }
  const callEnd=document.createElement('div');
  callEnd.className='crm-dialog-end';
  callEnd.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 13a12 12 0 0 1-4-8l2-2h3l2 5-2 2m5 6 2-2 5 2v3l-2 2a12 12 0 0 1-8-4M21 3 3 21"/></svg>';
  callEnd.append(text('p','Звонок завершен. Карточка клиента уже заполнена.','examples.call-end'));
  examples.append(speakers,pairs,callEnd);

  return [
    overview,
    posterNote('crm',['intro',1256,1182],'Не все CRM должны быть для руководителя. Эта создавалась с любовью к продажникам.','intro'),
    posterVideo('crm','Демонстрация CRM'),
    posterNote('crm',['cold-calls',1312,1199,'png'],'Холодные звонки должны быть холодными, а не страшными.','cold-calls'),
    examples,
    ...crmSections.map(({id,title,description,size})=>{
      const figure=document.createElement('figure');
      const img=posterImage('crm',id+'.png',...size,'Интерфейс CRM — '+title);
      figure.className='crm-screenshot';
      figure.append(posterShot(img,title),text('figcaption',description,id+'.description'));
      return figure;
    })
  ];
}

function leadgenGallery(){
  const text=(tag,value,key)=>posterText('parser',tag,value,key);
  const flow=document.createElement('section');
  flow.className='leadgen-flow';
  const diagram=document.createElement('div');
  diagram.className='leadgen-flow-diagram';
  const actions=document.createElement('ul');
  actions.className='leadgen-flow-actions';
  actions.append(
    text('li','Выбираешь нишу','flow.niche'),
    text('li','Задаешь условия','flow.conditions'),
    text('li','Запускаешь','flow.start')
  );
  const arrow=document.createElement('span');
  arrow.className='leadgen-flow-arrow';
  arrow.setAttribute('aria-hidden','true');
  arrow.textContent='→';
  const processes=document.createElement('div');
  processes.className='leadgen-flow-processes';
  for(const group of [
    [['search','Поиск'],['contacts','Сбор контактов'],['cleanup','Очистка']],
    [['filter','Фильтрация'],['analysis','Анализ бизнеса']],
    [['personalization','Персонализация'],['mailing','Рассылка'],['control','Контроль']]
  ]){
    const row=document.createElement('ul');
    row.append(...group.map(([key,label])=>text('li',label,'flow.'+key)));
    processes.append(row);
  }
  diagram.append(actions,arrow,processes);
  flow.append(
    diagram,
    text('p','Ты управляешь процессом, а не выполняешь каждый его этап.','flow.caption')
  );

  const screenshots=[
    ['contacts','Сбор компаний и контактов ЛПР','Сбор компаний, контактов ЛПР и отбор целевых клиентов.'],
    ['offer','Персонализация оффера','Анализ бизнеса и подготовка персональных предложений.'],
    ['mailing','Авторассылка','Управление очередью рассылки, приоритетами и ошибками отправки.']
  ];
  return [
    flow,
    posterVideo('parser','Демонстрация ЛИДГЕНа'),
    posterNote('parser',['intro-v2',973,1020],'Собрать тысячу контактов несложно. Собрать тысячу нужных уже интереснее.','contacts.note'),
    ...screenshots.map(([id,title,description])=>{
      const figure=document.createElement('figure');
      figure.className='crm-screenshot';
      const img=posterImage('parser',id+'.png',2880,2048,title);
      figure.append(posterShot(img,title),text('figcaption',description,id+'.description'));
      return figure;
    }),
    posterNote('parser',['mailing',1007,1179],'Теперь эта штука по тому же принципу лидгенит вас.','mailing.note')
  ];
}

function posterShot(img,label){
  let shot=img;
  if(imageDialog&&fullImage){
    shot=document.createElement('button');
    shot.type='button';
    shot.setAttribute('aria-label','Увеличить: '+label);
    shot.append(img);
    shot.addEventListener('click',()=>{
      fullImage.src=img.src;fullImage.alt=img.alt;
      imageDialog.classList.add('is-poster-image');
      imageDialog.showModal();
      imageDialog.scrollTop=0;
      imageDialog.scrollLeft=0;
    });
  }
  shot.className='crm-feature-shot';
  return shot;
}

function tablesGallery(){
  const copy=(tag,value,key)=>posterText('analytics',tag,value,key);
  const decisions=document.createElement('div');
  decisions.className='tables-decisions';
  const questions=document.createElement('ul');
  questions.append(
    copy('li','Где зарабатываем','decisions.earn'),
    copy('li','Где теряем','decisions.lose'),
    copy('li','Куда расти','decisions.grow')
  );
  decisions.append(questions);

  const video=document.createElement('video');
  video.className='crm-feature-shot tables-video';
  video.playsInline=true;
  video.loop=true;
  video.preload='none';
  video.defaultMuted=true;
  video.poster='/portfolio/assets/tables-popup/analytics-poster.png';
  video.src='/portfolio/assets/tables-popup/analytics.mp4';

  const figure=(media,label,key)=>{
    const item=document.createElement('figure');
    item.append(media,copy('figcaption',label,'media.'+key));
    return item;
  };
  const materials=document.createElement('div');
  materials.className='tables-materials';
  materials.append(figure(video,'УЧЕТ И ОТСЛЕЖИВАНИЕ ПРОДАЖ','sales'));
  for(const [file,width,height,label] of [
    ['planner-month',1761,893,'ПЛАНЕР НА МЕСЯЦ'],
    ['planner-year',1745,901,'ПЛАНЕР НА ГОД'],
    ['marketing-report',2560,1469,'МАРКЕТИНГОВАЯ ОТЧЕТНОСТЬ'],
    ['expense-tracking',2560,1671,'ОТСЛЕЖИВАНИЕ РАСХОДОВ']
  ]){
    materials.append(figure(posterShot(posterImage('analytics',file+'.png',width,height,label),label),label,file));
  }
  return [decisions,materials];
}

function cpqGallery(){
  const content=document.createElement('template');
  content.innerHTML=`
    <section class="cpq-workspace" aria-label="Схема CPQ">
      <div class="cpq-diagram">
        <ul class="cpq-sources"><li data-edit-id="case.cpq.presentation.copy.034">Каталоги</li><li data-edit-id="case.cpq.presentation.workspace.prices">Прайсы и остатки</li><li data-edit-id="case.cpq.presentation.copy.029">Расчеты</li><li data-edit-id="case.cpq.presentation.copy.030">Согласования</li><li data-edit-id="case.cpq.presentation.copy.031">Документы</li></ul>
        <svg class="cpq-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
        <div class="cpq-logic"><strong data-edit-id="case.cpq.presentation.copy.016">CPQ</strong><span data-edit-id="case.cpq.presentation.workspace.core">Единая логика подготовки КП</span></div>
        <svg class="cpq-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
        <div class="cpq-document">
          <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h11l7 7v15a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm2 10h10m-10 6h6"/></svg>
          <span data-edit-id="case.cpq.presentation.workspace.offer">Готовое КП</span>
        </div>
      </div>
      <p data-edit-id="case.cpq.presentation.workspace.description">Система объединяет данные, расчеты и бизнес-правила промышленного B2B в одном интерфейсе</p>
    </section>
    <section class="cpq-scope" aria-label="Компетенции">
      <ul><li data-edit-id="case.cpq.presentation.scope.analysis">Анализ бизнес-процессов</li><li data-edit-id="case.cpq.presentation.scope.architecture">Проектирование архитектуры</li><li data-edit-id="case.cpq.presentation.scope.rules">Формализация бизнес-правил</li><li data-edit-id="case.cpq.presentation.scope.prototype">Разработка прототипа</li></ul>
    </section>
    <section class="cpq-details" aria-label="Требования, правила и критерии приемки">
      <ul class="cpq-metrics"><li><strong data-edit-id="case.cpq.presentation.copy.051">30</strong><span data-edit-id="case.cpq.presentation.copy.052">Требований к системе</span></li><li><strong data-edit-id="case.cpq.presentation.copy.053">24</strong><span data-edit-id="case.cpq.presentation.copy.054">Бизнес-правила</span></li><li><strong data-edit-id="case.cpq.presentation.copy.055">27</strong><span data-edit-id="case.cpq.presentation.copy.056">Критериев приемки</span></li></ul>
      <p class="cpq-topics" data-edit-id="case.cpq.presentation.metrics.topics">Каталоги · Ценообразование · Совместимость · Маржинальность · Согласования · Документы · Контроль сроков</p>
    </section>
    <figure class="cpq-offer">
      <div><a href="/portfolio/assets/cpq-popup/offer.pdf" target="_blank" rel="noopener" aria-label="Открыть сформированное КП в PDF"><img src="/portfolio/assets/cpq-popup/offer-preview.png" alt="Первая страница коммерческого предложения NORDMECH" loading="lazy" decoding="async"></a></div>
      <figcaption data-edit-id="case.cpq.presentation.offer.caption">Коммерческое предложение, сформированное демонстрационным калькулятором. Синтетические данные</figcaption>
    </figure>
  `;
  const [workspace,scope,details,offer]=content.content.children;
  const video=posterVideo('cpq','Демонстрация прототипа калькулятора NORDMECH CPQ','interface.png');
  video.defaultMuted=true;
  video.muted=true;
  const note=posterNote('cpq',['intro',1254,1172],"Каталоги, прайсы, согласования, документы. Все это не нужно шерстить самому, все в одном месте и быстром доступе",'workspace.note');
  return [workspace,video,note,scope,details,offer];
}

const titleAccents={
  cpq:posterText('cpq','span',"ОТ ЗАПРОСА ДО ГОТОВОГО КП",'title-accent'),
  crm:posterText('crm','span',"СО СВОИМ МНЕНИЕМ",'title-accent'),
  parser:posterText('parser','span',"СБОР И СОРТИРОВКА ЛИДОВ",'title-accent'),
  analytics:posterText('analytics','span','ПОНЯТНАЯ КАРТИНА БИЗНЕСА.','decisions.result')
};
for(const node of Object.values(titleAccents)){
  node.className='crm-title-accent';
  node.id='crm-title-accent';
}
const tablesStatement=posterText('analytics','p','НЕ ПРОСТО КРАСИВЫЕ ГРАФИКИ.','decisions.statement');
tablesStatement.className='tables-title-statement';
const intro=title.parentElement;
const headingMetrics=document.createElement('canvas').getContext('2d');

const caseHeadingVectors={"crm":{"text":"CRM","width":180.908203125,"actualBoundingBoxLeft":0,"actualBoundingBoxRight":180.228515625,"actualBoundingBoxAscent":83,"actualBoundingBoxDescent":4,"fontBoundingBoxAscent":101,"fontBoundingBoxDescent":21},"parser":{"text":"ЛИДГЕН","width":315.966796875,"actualBoundingBoxLeft":3,"actualBoundingBoxRight":314.44921875,"actualBoundingBoxAscent":81,"actualBoundingBoxDescent":16,"fontBoundingBoxAscent":101,"fontBoundingBoxDescent":21},"analytics":{"text":"ТАБЛИЦЫ","width":404.541015625,"actualBoundingBoxLeft":2,"actualBoundingBoxRight":404.533203125,"actualBoundingBoxAscent":81,"actualBoundingBoxDescent":16,"fontBoundingBoxAscent":101,"fontBoundingBoxDescent":21},"cpq":{"text":"АВТО КП","width":333.49609375,"actualBoundingBoxLeft":4,"actualBoundingBoxRight":331.978515625,"actualBoundingBoxAscent":83,"actualBoundingBoxDescent":4,"fontBoundingBoxAscent":101,"fontBoundingBoxDescent":21}};
function measureHeading(node,fontSize){
 const v=node===title&&caseHeadingVectors[title.dataset.vectorCase];
 if(v&&node.textContent===v.text){const size=fontSize||parseFloat(getComputedStyle(title).fontSize);return Object.fromEntries(Object.entries(v).filter(([k])=>k!=='text').map(([k,n])=>[k,n*size/100]));}
  const {fontFamily,fontSize:currentSize,fontWeight}=getComputedStyle(node);
  headingMetrics.font=fontWeight+' '+(fontSize?fontSize+'px':currentSize)+' '+fontFamily;
  return headingMetrics.measureText(node.textContent.trim().replace(/\s+/g,' '));
}

function fitCaseHeading(){
  const accent=intro.querySelector('.crm-title-accent');
  if(!caseDialog.open||!accent||!headingMetrics)return;
  const vectorData=caseHeadingVectors[title.dataset.vectorCase];
  const vectorMatches=title.textContent===vectorData?.text;
  title.toggleAttribute('data-vector-custom',!vectorMatches);
  if(vectorMatches&&!title.querySelector('.case-heading-vector')){
    const image=document.createElement('img');
    image.className='case-heading-vector';
    image.src='/portfolio/assets/headlines/case-'+title.dataset.vectorCase+'-v2.svg';
    image.alt='';
    image.setAttribute('aria-hidden','true');
    title.append(image);
  }
  title.style.removeProperty('font-size');
  const titleSizeLimit=parseFloat(getComputedStyle(title).fontSize);
  const {paddingLeft,paddingRight}=getComputedStyle(intro);
  const width=intro.clientWidth-parseFloat(paddingLeft)-parseFloat(paddingRight);
  const scale=caseDialog.classList.contains('is-crm')?1.24:1;
  const inkWidth=metrics=>metrics.actualBoundingBoxLeft+metrics.actualBoundingBoxRight;
  const natural=measureHeading(title,100);
  const titleSize=Math.min(titleSizeLimit,100*width/Math.max(1,inkWidth(natural)*scale));
  const titleInk=measureHeading(title,titleSize);
  title.style.fontSize=titleSize+'px';title.style.width=titleInk.width+'px';title.style.height=titleSize+'px';
  title.style.setProperty('--case-heading-left',titleInk.actualBoundingBoxLeft*scale+'px');
  title.style.setProperty('--case-title-scale',scale);

  // Match the painted edges, including each font's side bearings.
  const accentInk=measureHeading(accent,100);
  const targetWidth=inkWidth(titleInk)*scale;
  let accentSize=inkWidth(accentInk)?100*targetWidth/inkWidth(accentInk):16;
  let fittedInk=measureHeading(accent,accentSize);
  // Font hinting can shift glyph edges at small sizes.
  for(let attempt=0;attempt<2&&inkWidth(fittedInk);attempt++){
    const nextSize=accentSize*targetWidth/inkWidth(fittedInk);
    const nextInk=measureHeading(accent,nextSize);
    if(Math.abs(inkWidth(nextInk)-targetWidth)>=Math.abs(inkWidth(fittedInk)-targetWidth))break;
    accentSize=nextSize;
    fittedInk=nextInk;
  }
  accent.style.fontSize=accentSize+'px';
  accent.style.setProperty('--case-heading-left',fittedInk.actualBoundingBoxLeft+'px');

  // Leave the same optical gap after the lowest visible part of each title.
  const firstLine=accent.previousElementSibling===tablesStatement?tablesStatement:accent;
  const firstInk=measureHeading(firstLine);
  firstLine.style.setProperty('--case-heading-left',firstInk.actualBoundingBoxLeft+'px');
  const baseline=(node,ink)=>(parseFloat(getComputedStyle(node).lineHeight)+ink.fontBoundingBoxAscent-ink.fontBoundingBoxDescent)/2;
  const gap=8;
  firstLine.style.marginTop=(gap+baseline(title,titleInk)+titleInk.actualBoundingBoxDescent-title.offsetHeight-baseline(firstLine,firstInk)+firstInk.actualBoundingBoxAscent)+'px';
}
new ResizeObserver(fitCaseHeading).observe(intro);
new MutationObserver(fitCaseHeading).observe(intro,{childList:true,characterData:true,subtree:true});
document.fonts?.load('700 16px "Resume Open Sans"').then(fitCaseHeading);
document.querySelectorAll('[data-case]').forEach(button=>button.addEventListener('click',()=>{
  const id=button.dataset.case;
  if(!Object.hasOwn(cases,id))return;
  const data=cases[id],crm=id==='crm',leadgen=id==='parser';
  const titleAccent=titleAccents[id];
  caseTrigger=button;
  caseDialog.classList.toggle('is-crm',crm);
  caseDialog.classList.toggle('is-leadgen',leadgen);
  caseDialog.classList.toggle('is-tables',id==='analytics');
  caseDialog.classList.toggle('is-cpq',id==='cpq');
  caseDialog.setAttribute('aria-labelledby',titleAccent?'dialog-title crm-title-accent':'dialog-title');
  intro.querySelector('.crm-title-accent')?.remove();
  tablesStatement.remove();
  if(id==='analytics')title.after(tablesStatement,titleAccent);
  else if(titleAccent)title.after(titleAccent);
  title.dataset.vectorCase=id;category.textContent=data.category;title.textContent=data.title;summary.textContent=crm?'':data.summary;
  description.replaceChildren(...(crm?[]:data.blocks).map(([heading,body])=>{
    const item=document.createElement('div'),h=document.createElement('h3'),p=document.createElement('p');
    h.textContent=heading;p.textContent=body;item.append(h,p);return item;
  }));
  if(crm||leadgen){
    gallery.replaceChildren(...(crm?crmGallery():leadgenGallery()));
  }
  else if(id==='analytics')gallery.replaceChildren(...tablesGallery());
  else if(id==='cpq')gallery.replaceChildren(...cpqGallery());
  else gallery.replaceChildren(...data.images.map(([file,caption])=>{
    const figure=document.createElement('figure'),b=document.createElement('button'),img=document.createElement('img');
    const captionElement=document.createElement('figcaption');
    captionElement.textContent=caption;
    b.type='button';
    img.src='assets/'+file;img.alt=caption;b.setAttribute('aria-label','Увеличить: '+caption);b.append(img);
    if(imageDialog&&fullImage)b.addEventListener('click',()=>{
      fullImage.src=img.src;fullImage.alt=img.alt;imageDialog.classList.remove('is-poster-image');imageDialog.showModal();
    });
    figure.append(b,captionElement);return figure;
  }));
  window.portfolioTextEditor?.decorateCase?.(id);
  caseDialog.showModal();caseDialog.scrollTop=0;
  for(const video of gallery.querySelectorAll('video')){
    video.controls=true;
    video.muted=true;
    video.play().catch(()=>{}); // Native controls remain available if autoplay is blocked.
  }
  fitCaseHeading();

  if(titleAccent||id==='analytics')closeCaseButton?.focus({preventScroll:true});
}));
closeCaseButton?.addEventListener('click',()=>caseDialog.close());
if(imageDialog)$('.close-image')?.addEventListener('click',()=>imageDialog.close());
[caseDialog,imageDialog].filter(Boolean).forEach(closeOnBackdrop);
caseDialog.addEventListener('close',()=>{
  gallery.querySelector('video')?.pause();
  caseTrigger?.focus();
});
}

function initResume(){
  const triggers=[$('#resume-monitor'),$('#hero-resume')].filter(Boolean),dialog=$('#resume-dialog');
  if(!triggers.length||!dialog)return;
  let lastTrigger;
  triggers.forEach(trigger=>trigger.addEventListener('click',()=>{lastTrigger=trigger;dialog.showModal();dialog.scrollTop=0;}));
  dialog.querySelector('[data-resume-close]')?.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>lastTrigger?.focus());
  closeOnBackdrop(dialog);
}

initCases();
initResume();

// Animate the covers as soon as a touchscreen touches them.
document.querySelectorAll('.project-visual').forEach(cover=>{
  let release;
  cover.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse')return;
    clearTimeout(release);cover.classList.add('is-touching');
  },{passive:true});
  const reset=()=>{clearTimeout(release);release=setTimeout(()=>cover.classList.remove('is-touching'),450);};
  cover.addEventListener('pointerup',reset,{passive:true});
  cover.addEventListener('pointercancel',reset,{passive:true});
  cover.addEventListener('pointerleave',reset,{passive:true});
});

// Keep the reference heading within its column when its editable copy changes.
const whyTitle=document.querySelector('.why-reference #why-title');
if(whyTitle){
 let whyFrame;
 const fitWhyTitle=()=>{
  cancelAnimationFrame(whyFrame);
  whyFrame=requestAnimationFrame(()=>{
   [...whyTitle.children].forEach((line,index)=>{
    if(mobileHero.matches&&line.querySelector('.mobile-headline-vector img')?.offsetWidth){
     line.style.removeProperty('--why-scale');
     return;
    }
    const previous=parseFloat(line.style.getPropertyValue('--why-scale'))||1;
    const range=document.createRange();range.selectNodeContents(line);
    const natural=line.querySelector('.headline-vector')?.offsetWidth||range.getBoundingClientRect().width/previous;
    const target=whyTitle.clientWidth*(index===0?.88:1);
    if(natural)line.style.setProperty('--why-scale',String(Math.min(1.1,target/natural)));
   });
  });
 };
 new ResizeObserver(fitWhyTitle).observe(whyTitle);
 new MutationObserver(fitWhyTitle).observe(whyTitle,{childList:true,characterData:true,subtree:true});
 document.fonts?.ready.then(fitWhyTitle);fitWhyTitle();
}
