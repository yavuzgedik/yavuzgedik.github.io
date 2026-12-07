'use strict';
(() => {
const $ = id => document.getElementById(id);
const course = Array.isArray(window.COURSE) && window.COURSE.length ? window.COURSE : null;
if(!course){
 $('main').innerHTML='<div class="empty"><strong>Ders içerikleri yüklenemedi.</strong><p>content.js dosyasının index.html ile aynı klasörde olduğundan emin ol, sonra sayfayı yenile.</p></div>';
 $('breadcrumb').textContent='İçerik yüklenemedi';
 return;
}
const key = 'matematik-atolyesi-v1';
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const flat = course.flatMap(t => t.lessons.map(l => ({topic:t,lesson:l,key:`${t.id}/${l.id}`})));
const questionCount = flat.reduce((sum,x) => sum+x.lesson.questions.length,0);
const countQuestions = t => t.lessons.reduce((sum,l) => sum+l.questions.length,0);
const VISUALS = ['power','factors','root','line','scale','bars','pie','graphs'];
const visualOf = l => VISUALS.includes(l.visual) ? l.visual : '';
let state = {answers:{},done:{}};
let storageAvailable = true;
try { const stored = JSON.parse(localStorage.getItem(key)||'null'); if(stored && typeof stored==='object') state={answers:stored.answers||{},done:stored.done||{}}; } catch { storageAvailable=false; }
let current = null;
let selected = {};
let presentation = false;
let toastTimer;
let searchOrigin = null;
let searchTimer;
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{storageAvailable=false;toast('Tarayıcı kaydı kullanılamıyor; bu oturumda çalışmaya devam edebilirsin.');}}
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4000);}
const routeTo = (topic,lesson='') => `#konu/${topic}${lesson?'/'+lesson:''}`;
const topicStyle = t => `--accent:${t.color};--tint:${t.tint};--deep:${t.deep||t.color}`;
function applyTopicTheme(t){
 const style=document.body.style;
 if(t){style.setProperty('--accent',t.color);style.setProperty('--tint',t.tint);style.setProperty('--deep',t.deep||t.color);}
 else{style.removeProperty('--accent');style.removeProperty('--tint');style.removeProperty('--deep');}
}
const countDone = t => t.lessons.filter(l=>state.done[`${t.id}/${l.id}`]).length;
const minus = value => String(value).replace('-','−');
const signed = value => (value>0?'+':'')+minus(value);
const trNum = (value,digits=2) => minus(Number(value).toLocaleString('tr-TR',{maximumFractionDigits:digits}));
function updateProgress(){
 const total=flat.filter(x=>state.done[x.key]).length;
 $('total-progress').textContent=`${total} / ${flat.length}`;
 $('global-progress').max=flat.length;$('global-progress').value=total;
 $('global-progress').setAttribute('aria-label',`${flat.length} başlıktan ${total} tanesi çalışıldı`);
 $('topic-nav').innerHTML=course.map(t=>`<button class="topic-nav-item ${current?.topic?.id===t.id?'active':''}" data-go="${routeTo(t.id)}" style="${topicStyle(t)}" ${current?.topic?.id===t.id?'aria-current="true"':''}><span class="nav-symbol" aria-hidden="true">${t.symbol}</span><span>${esc(t.title)}</span><span class="nav-count">${countDone(t)}/${t.lessons.length}</span></button>`).join('');
}
function closeMenu(){document.body.classList.remove('menu-open');$('menu-button').setAttribute('aria-expanded','false');$('scrim').hidden=true;}
function navigate(hash){const target=hash==='#'?'':hash;if((location.hash||'')===target){render();}else location.hash=target||'#';closeMenu();}
function render(focusMain=true){
 selected={};current=null;applyTopicTheme(course.find(t=>t.id===location.hash.slice(1).split('/')[1]));
 const parts=location.hash.slice(1).split('/');
 const topic=course.find(t=>t.id===parts[1]);
 if(parts[0]==='konu'&&topic){
  const lesson=topic.lessons.find(l=>l.id===parts[2]);
  current={topic,lesson};
  if(lesson)renderLesson(topic,lesson);else renderTopic(topic);
 }else if(parts[0]==='kaynaklar'){renderSources();}
 else if(parts[0]==='ara'){let query='';try{query=decodeURIComponent(parts.slice(1).join('/'));}catch{}renderSearch(query);}
 else renderHome();
 updateProgress();
 if(focusMain){$('main').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
}
const printHead = crumb => `<div class="print-head" aria-hidden="true"><span class="print-head-brand">m² Matematik Atölyesi</span><span class="print-head-meta">8. sınıf · ${esc(crumb)}</span></div>`;
function setMain(html,crumb,title){
 $('main').innerHTML=printHead(crumb)+html;$('breadcrumb').textContent=crumb;document.title=`${title} · Matematik Atölyesi`;}
const art = `<svg viewBox="0 0 320 260" fill="none" aria-hidden="true"><g stroke-linejoin="round"><path d="M112 90L192 150L252 70L172 10Z" fill="#ebbc6926" stroke="#ebbc69" stroke-width="2"/><path d="M112 150L112 90L52 90L52 150Z" fill="#ffffff10" stroke="#7f9c8b" stroke-width="1.5"/><path d="M112 150L192 150L192 230L112 230Z" fill="#ffffff10" stroke="#7f9c8b" stroke-width="1.5"/><path d="M112 90L192 150L112 150Z" fill="#2a6948" stroke="#cfe0d6" stroke-width="2"/><path d="M112 136H126V150" stroke="#cfe0d6" stroke-width="1.5"/></g><text x="72" y="127" fill="#cfe0d6" font-size="19" font-family="Georgia,serif" font-style="italic">a²</text><text x="142" y="197" fill="#cfe0d6" font-size="19" font-family="Georgia,serif" font-style="italic">b²</text><text x="172" y="87" fill="#ebbc69" font-size="21" font-family="Georgia,serif" font-style="italic">c²</text><text x="24" y="247" fill="#9dbcab" font-size="17" font-family="Georgia,serif" font-style="italic">a² + b² = c²</text></svg>`;
function renderHome(){
 const done=flat.filter(x=>state.done[x.key]).length;
 const next=flat.find(x=>!state.done[x.key])||flat[0];
 setMain(`<section class="hero"><div><div class="eyebrow">KÜÇÜK ADIMLAR, SAĞLAM TEMELLER</div><h1>Matematiği birlikte<br><em>anlayarak öğrenelim.</em></h1><p>Konu seç, örneği keşfet, kendin dene. Her sorunun arkasındaki düşünceyi adım adım gör.</p><div class="hero-footer"><button class="primary" data-go="${routeTo(next.topic.id,next.lesson.id)}">${done?'Çalışmaya devam et':'Öğrenmeye başla'}</button><span>${course.length} konu · ${flat.length} başlık · ${questionCount} soru</span></div></div><div class="hero-art">${art}</div></section>
 <div class="section-head"><div><h2>Konuları sırayla keşfedelim</h2><p>Bir başlığı anlayıp pratiklerini çözdükçe ilerle. Her derste kaldığın yerden devam et.</p></div><span>Kendi hızında öğren</span></div>
 <div class="topic-grid">${course.map((t,i)=>`<article class="topic-card" style="${topicStyle(t)}"><div class="card-top"><span class="card-symbol" aria-hidden="true">${t.symbol}</span><span>${i+1}. konu · ${t.lessons.length} başlık</span></div><h3>${esc(t.title)}</h3><p>${esc(t.description)}</p><div class="card-bottom"><span>${countDone(t)} / ${t.lessons.length} çalışıldı</span><button data-go="${routeTo(t.id)}">Konuyu aç</button></div></article>`).join('')}</div>
 <aside class="note-band"><strong>Ezberden önce anlam.</strong><p>Bir kuralı unuttuğunda örneğe dön. “Neden böyle?” sorusunun cevabı, bir sonraki sorunun anahtarı olabilir.</p></aside>${!storageAvailable?'<p class="mistake">Tarayıcı kaydı kullanılamıyor. İlerleme yalnız bu oturum boyunca tutulur.</p>':''}`,'Ders masası','Ders masası');
}
function renderTopic(t){
 setMain(`<section class="topic-heading" style="${topicStyle(t)}"><span class="card-symbol" aria-hidden="true">${t.symbol}</span><div><div class="eyebrow">KONU ATÖLYESİ</div><h1>${esc(t.title)}</h1><p>${esc(t.description)}</p><div class="topic-meta"><span>${t.lessons.length} başlık</span><span>${countQuestions(t)} pratik soru</span><span>${countDone(t)} başlık çalışıldı</span></div></div></section>
 <section class="topic-intro"><h2>Bu konunun sonunda</h2><p>${esc(t.goal)}</p><p><strong>Önce hatırla:</strong> ${esc(t.prerequisite)}</p></section>
 <div class="section-head"><div><h2>Adım adım ilerleyelim</h2><p>İlk kez çalışıyorsan sırayla; tekrar yapıyorsan istediğin başlıktan başla.</p></div></div><div class="topic-outline" style="${topicStyle(t)}">${t.lessons.map((l,i)=>`<button class="outline-item ${state.done[`${t.id}/${l.id}`]?'done':''}" data-go="${routeTo(t.id,l.id)}"><span class="step-num">${state.done[`${t.id}/${l.id}`]?'✓':String(i+1).padStart(2,'0')}</span><span><strong>${esc(l.title)}</strong><small>Anlatım · çözümlü örnek · ${l.questions.length} pratik</small></span></button>`).join('')}</div>`,t.title,t.title);
}
function renderLesson(t,l){
 const nextTopic=course[course.indexOf(t)+1];
 const ix=t.lessons.indexOf(l),lessonKey=`${t.id}/${l.id}`,visual=visualOf(l);
 const crumb=`${t.title} / ${ix+1}. başlık`;
 setMain(`<header class="lesson-header"><button class="text-button back-link" data-go="${routeTo(t.id)}">${esc(t.title)} / Bütün başlıklar</button><div class="eyebrow">BAŞLIK ${ix+1} / ${t.lessons.length}</div><h1>${esc(l.title)}</h1><p>${esc(t.goal)}</p></header>
 <div class="lesson-layout"><div><section class="content-card"><h2>Önce mantığını kuralım</h2><p>${esc(l.intro)}</p><div class="rule"><span class="small-label">AKLINDA KALSIN</span><div class="math">${esc(l.rule)}</div></div></section>${visual?explorerHTML(visual):''}</div><aside class="lesson-aside"><section class="content-card"><h2>Birlikte çözelim</h2><p class="worked-problem math">${esc(l.example)}</p><ol class="steps">${l.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></section><div class="mistake"><strong>Buraya dikkat</strong>${esc(l.mistake)}</div></aside></div>
 <section class="exercise-section" aria-labelledby="practice-title">${printHead(crumb)}<div class="exercise-title"><h2 id="practice-title">Şimdi sıra sende</h2><span>Önce cevapla, sonra çözümü aç.</span></div>${l.questions.map((q,i)=>quizHTML(q,`${lessonKey}/${i}`,i)).join('')}</section>
 <div class="lesson-bottom"><div><button id="complete-lesson" class="primary">${state.done[lessonKey]?'Başlık çalışıldı ✓':'Bu başlığı tamamla'}</button><small id="completion-help"></small></div><div>${ix?`<button data-go="${routeTo(t.id,t.lessons[ix-1].id)}">Önceki başlık</button>`:''}<button data-go="${ix<t.lessons.length-1?routeTo(t.id,t.lessons[ix+1].id):nextTopic?routeTo(nextTopic.id):routeTo(t.id)}">${ix<t.lessons.length-1?'Sonraki başlık':nextTopic?'Sonraki konu':'Konuya dön'}</button></div></div>`,crumb,l.title);
 l.questions.forEach((q,i)=>{const id=`${lessonKey}/${i}`;syncQuiz(document.querySelector(`[data-quiz="${CSS.escape(id)}"]`),q,id);});
 if(visual)setupExplorer(visual);
 updateComplete();
}
const optionLetter = k => k<26 ? String.fromCharCode(65+k) : String(k+1);
const quizDomId = id => 'q-'+id.replace(/[^a-zA-Z0-9]+/g,'-');
function quizHTML(q,id,index){
 const titleId=quizDomId(id);
 return `<article class="quiz-card" data-quiz="${esc(id)}"><div class="quiz-number">PRATİK ${index+1}</div><h3 class="quiz-question math" id="${titleId}">${esc(q.question)}</h3><div class="options" role="radiogroup" aria-labelledby="${titleId}">${q.options.map((o,k)=>`<button class="option" type="button" role="radio" aria-checked="false" tabindex="${k?-1:0}" data-option="${k}"${k===q.answer?' data-correct="true"':''}><span class="letter" aria-hidden="true">${optionLetter(k)}</span><span class="math">${esc(o)}</span></button>`).join('')}</div><div class="quiz-feedback" aria-live="polite"></div><div class="quiz-actions"><button class="primary" data-action="check" disabled>Cevabımı kontrol et</button><button class="secondary" data-action="solution" hidden aria-expanded="false">Adım adım çözümü gör</button><button class="text-button" data-action="retry" hidden>Yeniden dene</button></div><div class="solution" hidden><h4>Çözümün mantığı</h4><ol class="steps">${q.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><p><strong>Doğru cevap:</strong> ${esc(q.options[q.answer])}</p></div></article>`;
}
function answerOf(q,id){
 const a=state.answers[id];
 return a && Number.isInteger(a.selected) && a.selected>=0 && a.selected<q.options.length ? a : null;
}
function syncQuiz(card,q,id){
 if(!card)return;
 const answered=answerOf(q,id);
 const pick=answered?answered.selected:(Number.isInteger(selected[id])?selected[id]:null);
 card.querySelectorAll('[data-option]').forEach((b,k)=>{
  const on=pick===k;
  b.classList.toggle('selected',on);
  b.classList.toggle('correct',!!answered&&on&&k===q.answer);
  b.classList.toggle('incorrect',!!answered&&on&&k!==q.answer);
  b.setAttribute('aria-checked',on?'true':'false');
  if(answered)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled');
  b.tabIndex=(pick===null?k===0:on)?0:-1;
 });
 const feedback=card.querySelector('.quiz-feedback');
 const wanted=answered?feedbackHTML(q,answered):'';
 if(feedback.innerHTML!==wanted)feedback.innerHTML=wanted;
 const check=card.querySelector('[data-action="check"]');
 check.hidden=!!answered;check.disabled=pick===null;
 const solution=card.querySelector('[data-action="solution"]'),retry=card.querySelector('[data-action="retry"]');
 solution.hidden=!answered;retry.hidden=!answered;
 const open=!!(answered&&answered.revealed);
 solution.textContent=open?'Çözümü gizle':'Adım adım çözümü gör';
 solution.setAttribute('aria-expanded',open?'true':'false');
 card.querySelector('.solution').hidden=!open;
}
function feedbackHTML(q,a){const correct=a.selected===q.answer;return `<div class="feedback ${correct?'success':'error'}"><strong>${correct?'Doğru düşündün.':'Bu cevap doğru değil.'}</strong> ${correct?'Şimdi çözümdeki adımlarla kendi yöntemini karşılaştır.':'Çözümü açıp nerede farklı düşündüğünü inceleyebilirsin.'}</div>`;}
function findQuestion(id){const [tid,lid,idx]=id.split('/');return course.find(t=>t.id===tid)?.lessons.find(l=>l.id===lid)?.questions[Number(idx)];}
function quizAction(btn){
 const card=btn.closest('[data-quiz]');if(!card)return;
 const id=card.dataset.quiz,q=findQuestion(id);if(!q)return;
 if(btn.dataset.option!==undefined){
  if(answerOf(q,id))return;
  selected[id]=Number(btn.dataset.option);
  syncQuiz(card,q,id);btn.focus();
  return;
 }
 const action=btn.dataset.action;
 if(action==='check'){
  if(!Number.isInteger(selected[id]))return;
  state.answers[id]={selected:selected[id],revealed:false};save();
  syncQuiz(card,q,id);
  card.querySelector('[data-action="solution"]').focus();
  updateComplete();
 }else if(action==='solution'){
  const a=state.answers[id];if(!a)return;
  a.revealed=!a.revealed;save();
  syncQuiz(card,q,id);btn.focus();
 }else if(action==='retry'){
  delete state.answers[id];delete selected[id];
  const lessonKey=id.split('/').slice(0,2).join('/');
  const wasDone=!!state.done[lessonKey];
  delete state.done[lessonKey];
  save();syncQuiz(card,q,id);
  card.querySelector('[data-option="0"]').focus();
  updateComplete();
  if(wasDone){updateProgress();toast('Bu soruyu yeniden açtın; başlığın “çalışıldı” işareti kaldırıldı.');}
 }
}
function updateComplete(){
 if(!current?.lesson)return;
 const k=`${current.topic.id}/${current.lesson.id}`;
 const total=current.lesson.questions.length;
 const answered=current.lesson.questions.filter((q,i)=>answerOf(q,`${k}/${i}`)).length;
 const all=answered===total;
 const btn=$('complete-lesson');if(!btn)return;
 const done=!!state.done[k];
 btn.disabled=!all||done;
 btn.textContent=done?'Başlık çalışıldı ✓':'Bu başlığı tamamla';
 $('completion-help').textContent=done?'Bu başlık çalışma listene kaydedildi.':all?'Hazırsan başlığı çalışıldı olarak işaretle.':`Tamamlamak için soruların hepsini cevapla (${answered}/${total}).`;
}
function renderSearch(query){
 const cleaned=query.trim().toLocaleLowerCase('tr');
 const hits=cleaned?flat.filter(x=>`${x.topic.title} ${x.lesson.title} ${x.lesson.intro} ${x.lesson.rule}`.toLocaleLowerCase('tr').includes(cleaned)):[];
 setMain(`<header class="lesson-header"><div class="eyebrow">ATÖLYEDE ARA</div><h1>${query?`“${esc(query)}”`:'Bir kavram ara'}</h1><p>${cleaned?`${hits.length} başlık bulundu.`:'Menüdeki arama alanına bir konu veya kavram yaz.'}</p></header><div class="search-results">${hits.map(x=>`<a href="${routeTo(x.topic.id,x.lesson.id)}"><small>${esc(x.topic.title)}</small><strong>${esc(x.lesson.title)}</strong></a>`).join('')||'<div class="empty">Başka bir kelime deneyebilirsin: EBOB, karekök, bilimsel, grafik…</div>'}</div>`,'Arama','Konu ara');
}
function renderSources(){setMain(`<article class="resources"><div class="eyebrow">ÖĞRETMEN İÇİN</div><h1>Kaynaklar ve kullanım</h1><h2>Nasıl ilerleyelim?</h2><p>Her başlıkta önce kavramı anlat, birlikte çözülen örneği göster, ardından öğrencinin pratikleri cevaplamasını bekle. Cevap kontrolünden sonra adım adım çözüm açılır. “Çalışıldı” işareti bir başarı notu değil, o başlıkla çalışıldığını gösterir.</p><h2>Ders kaynakları</h2><p>Başlık kapsamı aşağıdaki Tayfun Hoca föyleriyle ilişkilidir. Bu sitedeki anlatımlar ve pratik sorular ders için özgün olarak hazırlanmıştır; föylerin kopyası değildir.</p><ul>${course.map(t=>`<li><a href="${t.source}" target="_blank" rel="noopener noreferrer">${esc(t.title)} konu föyü (PDF)</a></li>`).join('')}</ul><h2>İlerleme ve gizlilik</h2><p>Cevaplar ve çalışılan başlıklar yalnız bu cihazın tarayıcı depolamasında tutulur. Hesap, sunucuya veri gönderimi veya cihazlar arası eşitleme yoktur. Gizli pencerede ya da kayıt kapalıysa ilerleme kalıcı olmayabilir. Ortak cihazda yeni öğrenci için ilerlemeyi sıfırla.</p><h2>Her ders öncesi güncelleme</h2><p>Ders metinleri, örnekler ve sorular <code>content.js</code> dosyasındadır. Başlık kimliklerini koruyarak içerikleri güncelleyebilirsin. Soru seçeneklerini veya doğru cevabı değiştirirsen tarayıcıdaki önceki cevapları sıfırla. Yayınlama ve düzenleme adımları proje içindeki README.md dosyasındadır.</p><h2>Yazdırma ve sunum</h2><p>Sunum görünümü yan menüyü kaldırır ve anlatım alanını büyütür. Yazdırma yalnız açık sayfayı içerir; soruların çözümleri ancak onları açtıysan baskıda görünür. Konular arasında gezinmek için sunum görünümünü kapatabilirsin.</p></article>`,'Kaynaklar ve kullanım','Kaynaklar ve kullanım');}
function explorerHTML(type){
 if(type==='power')return `<section class="explorer"><h2>Bir de değiştirerek bakalım</h2><p>Tabanı ve üssü değiştir. Çarpanların nasıl değiştiğini izle.</p><div class="explorer-controls"><label>Taban <input id="exp-base" type="range" min="1" max="6" value="2"><output id="exp-base-out">2</output></label><label>Üs <input id="exp-power" type="range" min="0" max="5" value="3"><output id="exp-power-out">3</output></label></div><div id="explorer-result" class="math-output" aria-live="polite"></div></section>`;
 if(type==='factors')return `<section class="explorer"><h2>Bir sayının bütün çarpanları</h2><p>Sayıyı değiştir; kalansız bölenleri ve asal çarpanlarını gör.</p><div class="explorer-controls"><label>Sayı <input id="factor-number" type="range" min="2" max="72" value="12"><output id="factor-out">12</output></label></div><div id="factor-chips" class="chips"></div><p id="explorer-result" class="math-output" aria-live="polite"></p></section>`;
 if(type==='root')return `<section class="explorer"><h2>Kare ile karekök arasında</h2><p>Alanı değiştir. Karenin kenarı, alanın kareköküdür.</p><div class="explorer-controls"><label>Alan <input id="root-number" type="range" min="0" max="144" value="49"><output id="root-out">49</output></label></div><div id="root-picture"></div><p id="explorer-result" class="math-output" aria-live="polite"></p></section>`;
 if(type==='line')return `<section class="explorer"><h2>Değişimi grafikte gör</h2><p>Üç günlük sıcaklığı değiştir. Artış, azalış ve ortalamayı karşılaştır.</p><div class="explorer-controls">${[10,14,12].map((v,i)=>`<label>${i+1}. gün <input class="line-value" type="range" min="0" max="30" value="${v}"><output>${v}</output></label>`).join('')}</div><div id="graph-drawing"></div><p id="explorer-result" class="graph-caption" aria-live="polite"></p></section>`;
 if(type==='scale')return `<section class="explorer"><h2>Ölçeği okumayı deneyelim</h2><p>Bir aralığın kaç kişiyi gösterdiğini ve sütunun kaç aralık yükseldiğini değiştir.</p><div class="explorer-controls"><label>Bir aralık <input id="scale-step" type="range" min="1" max="10" value="5"><output id="scale-step-out">5</output></label><label>Yükseklik (aralık) <input id="scale-count" type="range" min="0" max="6" value="3"><output id="scale-count-out">3</output></label></div><div id="scale-drawing"></div><p id="explorer-result" class="graph-caption" aria-live="polite"></p></section>`;
 if(type==='bars')return `<section class="explorer"><h2>İki grubu karşılaştıralım</h2><p>Sayıları değiştir. Toplam, fark ve oran birlikte nasıl değişiyor?</p><div class="explorer-controls"><label>Kızlar <input class="bars-value" type="range" min="0" max="20" value="12"><output>12</output></label><label>Erkekler <input class="bars-value" type="range" min="0" max="20" value="8"><output>8</output></label></div><div id="bars-drawing"></div><p id="explorer-result" class="graph-caption" aria-live="polite"></p></section>`;
 if(type==='pie')return `<section class="explorer"><h2>Kesir, yüzde ve dilim açısı</h2><p>Toplamı ve grubu değiştir. Kesrin yüzdeye ve açıya nasıl döndüğünü izle.</p><div class="explorer-controls"><label>Toplam <input id="pie-total" type="range" min="4" max="36" step="2" value="24"><output id="pie-total-out">24</output></label><label>Grup <input id="pie-part" type="range" min="0" max="36" value="6"><output id="pie-part-out">6</output></label></div><div id="pie-drawing"></div><p id="explorer-result" class="math-output" aria-live="polite"></p></section>`;
 return `<section class="explorer"><h2>Aynı veri, farklı gösterim</h2><p>Öğrenci sayılarını değiştir. Tablo, sütun ve daire aynı veriyi anlatır.</p><div class="explorer-controls">${[['Futbol',12],['Basketbol',6],['Voleybol',6]].map(([n,v])=>`<label>${n} <input class="graph-value" type="range" min="0" max="24" value="${v}"><output>${v}</output></label>`).join('')}</div><div class="graph-tabs" role="group" aria-label="Grafik türü"><button data-graph="bar" aria-pressed="true">Sütun</button><button data-graph="pie" aria-pressed="false">Daire</button><button data-graph="table" aria-pressed="false">Tablo</button></div><div id="graph-drawing"></div><p id="explorer-result" class="graph-caption" aria-live="polite"></p></section>`;
}
const gcd=(a,b)=>b?gcd(b,a%b):a;
function pieSlice(cx,cy,r,from,to,fill){
 if(to-from>=2*Math.PI-1e-9)return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
 const big=to-from>Math.PI?1:0;
 return `<path d="M${cx} ${cy} L${cx+r*Math.cos(from)} ${cy+r*Math.sin(from)} A${r} ${r} 0 ${big} 1 ${cx+r*Math.cos(to)} ${cy+r*Math.sin(to)} Z" fill="${fill}" stroke="white" stroke-width="2"/>`;
}
function setupExplorer(type){
 if(type==='power'){
  const draw=()=>{const b=+$('exp-base').value,e=+$('exp-power').value;$('exp-base-out').value=b;$('exp-power-out').value=e;$('explorer-result').innerHTML=`${b}<sup>${e}</sup> = ${e?`${Array(e).fill(b).join(' × ')} = ${b**e}`:'1 (taban sıfır değil)'}`;};$('exp-base').oninput=draw;$('exp-power').oninput=draw;draw();
 }else if(type==='factors'){
  const draw=()=>{const n=+$('factor-number').value;$('factor-out').value=n;const divisors=[];for(let i=1;i<=n;i++)if(n%i===0)divisors.push(i);$('factor-chips').innerHTML=divisors.map(v=>`<span class="chip">${v}</span>`).join('');let a=n,ps=[];for(let i=2;i<=a;i++){let e=0;while(a%i===0){e++;a/=i;}if(e)ps.push(`${i}${e>1?`<sup>${e}</sup>`:''}`);}$('explorer-result').innerHTML=`${n} = ${ps.join(' × ')}`;};$('factor-number').oninput=draw;draw();
 }else if(type==='root'){
  const draw=()=>{const n=+$('root-number').value,r=Math.sqrt(n),size=r*11;$('root-out').value=n;$('root-picture').innerHTML=`<svg class="graph-svg" viewBox="0 0 300 190" role="img" aria-label="Alanı ${n} birimkare olan kare"><rect x="70" y="20" width="${size}" height="${size}" fill="var(--tint)" stroke="var(--accent)" stroke-width="2"/><text x="70" y="180" fill="var(--muted)" font-size="15">Alan: ${n} birim²</text></svg>`;$('explorer-result').textContent=Number.isInteger(r)?`√${n} = ${r}`:`${Math.floor(r)} < √${n} < ${Math.ceil(r)}; yaklaşık ${trNum(r)}`;};$('root-number').oninput=draw;draw();
 }else if(type==='scale'){
  const draw=()=>{
   const step=+$('scale-step').value,count=+$('scale-count').value;
   $('scale-step-out').value=step;$('scale-count-out').value=count;
   const unit=25,base=190,top=base-6*unit;
   const grid=Array.from({length:7},(_,i)=>`<line x1="60" y1="${base-i*unit}" x2="350" y2="${base-i*unit}" stroke="${i===count?'var(--accent)':'var(--rule-soft)'}"/><text x="14" y="${base+5-i*unit}" font-size="13">${i*step}</text>`).join('');
   $('scale-drawing').innerHTML=`<svg class="graph-svg" viewBox="0 0 380 ${base+40}" role="img" aria-label="Her aralık ${step} kişi; sütun ${count} aralık yüksek, yani ${count*step} kişi"><text x="12" y="${top-12}" font-size="13" fill="var(--muted)">Öğrenci sayısı</text>${grid}<rect x="150" y="${base-count*unit}" width="70" height="${count*unit}" rx="4" fill="var(--accent)"/><text x="185" y="${base+25}" text-anchor="middle" font-size="13">A sınıfı</text></svg>`;
   $('explorer-result').textContent=`${count} aralık × ${step} kişi = ${count*step} kişi. Aralık sayısı değil, bir aralığın değeri okunur.`;
  };
  $('scale-step').oninput=draw;$('scale-count').oninput=draw;draw();
 }else if(type==='bars'){
  const names=['Kızlar','Erkekler'],colors=['var(--accent)','#007c8c'];
  const inputs=[...document.querySelectorAll('.bars-value')];
  const draw=()=>{
   const v=inputs.map(i=>+i.value),sum=v[0]+v[1];
   inputs.forEach((x,i)=>x.nextElementSibling.value=v[i]);
   const unit=7,base=210;
   $('bars-drawing').innerHTML=`<svg class="graph-svg" viewBox="0 0 380 250" role="img" aria-label="${names.map((n,i)=>`${n} ${v[i]} kişi`).join(', ')}"><text x="12" y="20" font-size="13" fill="var(--muted)">Kişi sayısı</text>${[0,5,10,15,20].map(y=>`<line x1="55" y1="${base-y*unit}" x2="350" y2="${base-y*unit}" stroke="var(--rule-soft)"/><text x="24" y="${base+5-y*unit}" font-size="13">${y}</text>`).join('')}${v.map((n,i)=>`<rect x="${95+i*130}" y="${base-n*unit}" width="70" height="${n*unit}" rx="4" fill="${colors[i]}"/><text x="${130+i*130}" y="${base-8-n*unit}" text-anchor="middle" font-size="14" fill="var(--ink)">${n}</text><text x="${130+i*130}" y="${base+25}" text-anchor="middle" font-size="13">${names[i]}</text>`).join('')}</svg>`;
   $('explorer-result').textContent=sum?`Toplam ${sum} kişi. Fark ${Math.abs(v[0]-v[1])} kişi. Kızların oranı %${trNum(v[0]/sum*100,1)}.`:'Toplam sıfırken fark 0’dır ve oran hesaplanamaz.';
  };
  inputs.forEach(i=>i.oninput=draw);draw();
 }else if(type==='pie'){
  const draw=()=>{
   const total=+$('pie-total').value;
   const partInput=$('pie-part');
   partInput.max=total;
   const part=Math.min(+partInput.value,total);
   partInput.value=part;
   $('pie-total-out').value=total;$('pie-part-out').value=part;
   const angle=part/total*360,percent=part/total*100;
   const end=-Math.PI/2+2*Math.PI*part/total;
   $('pie-drawing').innerHTML=`<svg class="graph-svg" viewBox="0 0 400 250" role="img" aria-label="${total} kişinin ${part} kişisi; dilim ${trNum(angle,1)} derece"><circle cx="125" cy="120" r="90" fill="var(--tint)"/>${part?pieSlice(125,120,90,-Math.PI/2,end,'var(--accent)'):''}<circle cx="125" cy="120" r="90" fill="none" stroke="var(--rule)" stroke-width="2"/><rect x="250" y="95" width="13" height="13" rx="3" fill="var(--accent)"/><text x="273" y="107" font-size="14">Grup: ${part}</text><rect x="250" y="130" width="13" height="13" rx="3" fill="var(--tint)" stroke="var(--rule)"/><text x="273" y="142" font-size="14">Diğer: ${total-part}</text></svg>`;
   const d=gcd(part,total)||1;
   $('explorer-result').innerHTML=`${part}/${total}${part&&d>1&&part!==total?` = ${part/d}/${total/d}`:''}${part===total?' = 1 (bütün)':''} → %${trNum(percent,1)} → ${trNum(angle,1)}°`;
  };
  $('pie-total').oninput=draw;$('pie-part').oninput=draw;draw();
 }else if(type==='line'){
  const inputs=[...document.querySelectorAll('.line-value')];const draw=()=>{const v=inputs.map(i=>+i.value);inputs.forEach((x,i)=>x.nextElementSibling.value=v[i]);const points=v.map((y,i)=>`${65+i*120},${180-y*5}`).join(' ');$('graph-drawing').innerHTML=`<svg class="graph-svg" viewBox="0 0 380 230" role="img" aria-label="Sıcaklıklar sırasıyla ${v.join(', ')} derece"><text x="15" y="18" font-size="13" fill="var(--muted)">Sıcaklık (°C)</text>${[0,10,20,30].map(y=>`<line x1="45" y1="${180-y*5}" x2="350" y2="${180-y*5}" stroke="var(--rule-soft)"/><text x="14" y="${185-y*5}" font-size="13">${y}</text>`).join('')}<polyline points="${points}" fill="none" stroke="var(--accent)" stroke-width="3"/>${v.map((y,i)=>`<circle cx="${65+i*120}" cy="${180-y*5}" r="5" fill="var(--accent)"/><text x="${48+i*120}" y="210" font-size="14">${i+1}. gün</text>`).join('')}</svg>`;$('explorer-result').textContent=`1. değişim: ${signed(v[1]-v[0])} °C. 2. değişim: ${signed(v[2]-v[1])} °C. Ortalama: ${trNum(v.reduce((a,b)=>a+b,0)/v.length)} °C.`;};inputs.forEach(i=>i.oninput=draw);draw();
 }else{
  let graph='bar';const names=['Futbol','Basketbol','Voleybol'],colors=['var(--accent)','#007c8c','#7a63b5'];const inputs=[...document.querySelectorAll('.graph-value')];
  const draw=()=>{const v=inputs.map(i=>+i.value),sum=v.reduce((a,b)=>a+b,0);inputs.forEach((x,i)=>x.nextElementSibling.value=v[i]);let html='';
   if(graph==='table')html=`<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;text-align:left"><caption>Öğrencilerin spor tercihleri</caption><thead><tr><th>Spor</th><th>Sayı</th><th>Yüzde</th><th>Açı</th></tr></thead><tbody>${v.map((n,i)=>`<tr><th scope="row">${names[i]}</th><td>${n}</td><td>${sum?trNum(n/sum*100,1):'—'}${sum?'%':''}</td><td>${sum?trNum(n/sum*360,1):'—'}${sum?'°':''}</td></tr>`).join('')}</tbody></table></div>`;
   else if(graph==='bar')html=`<svg class="graph-svg" viewBox="0 0 380 250" role="img" aria-label="Sütun grafiği: ${names.map((n,i)=>`${n} ${v[i]} kişi`).join(', ')}"><text x="12" y="20" font-size="13" fill="var(--muted)">Öğrenci sayısı</text>${[0,6,12,18,24].map(y=>`<line x1="40" y1="${210-y*7}" x2="365" y2="${210-y*7}" stroke="var(--rule-soft)"/><text x="13" y="${215-y*7}" font-size="13">${y}</text>`).join('')}${v.map((n,i)=>`<rect x="${65+i*105}" y="${210-n*7}" width="50" height="${n*7}" rx="4" fill="${colors[i]}"/><text x="${90+i*105}" y="${202-n*7}" text-anchor="middle" font-size="14" fill="var(--ink)">${n}</text><text x="${90+i*105}" y="235" text-anchor="middle" font-size="13">${names[i]}</text>`).join('')}</svg>`;
   else if(!sum)html='<div class="empty">Daire grafiği için en az bir öğrenci ekle.</div>';
   else {let a=-Math.PI/2;const paths=v.map((n,i)=>{if(!n)return '';const b=a+2*Math.PI*n/sum;const path=pieSlice(125,120,90,a,b,colors[i]);a=b;return path;}).join('');html=`<svg class="graph-svg" viewBox="0 0 400 250" role="img" aria-label="Daire grafiği: ${names.map((n,i)=>`${n} ${Math.round(v[i]/sum*100)} yüzde`).join(', ')}">${paths}${names.map((n,i)=>`<rect x="240" y="${65+i*48}" width="13" height="13" rx="3" fill="${colors[i]}"/><text x="263" y="${77+i*48}" font-size="14">${n}</text><text x="263" y="${94+i*48}" font-size="12" fill="var(--muted)">${trNum(v[i]/sum*360,1)}°</text>`).join('')}</svg>`;}
   $('graph-drawing').innerHTML=html;$('explorer-result').textContent=`Toplam ${sum} öğrenci.${sum?' Dilimlerin toplamı 360°, yüzdelerin toplamı %100’dür. Yuvarlamadan dolayı gösterilen değerlerde küçük fark olabilir.':' Toplam sıfırken oran ve dilim açısı hesaplanamaz.'}`;
  };inputs.forEach(i=>i.oninput=draw);document.querySelectorAll('[data-graph]').forEach(b=>b.onclick=()=>{graph=b.dataset.graph;document.querySelectorAll('[data-graph]').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));draw();});draw();
 }
}
document.addEventListener('click',e=>{const btn=e.target.closest('button');if(!btn)return;if(btn.dataset.go){navigate(btn.dataset.go);return;}if(btn.closest('[data-quiz]')){quizAction(btn);return;}if(btn.id==='complete-lesson'&&current?.lesson){const k=`${current.topic.id}/${current.lesson.id}`;if(!state.done[k]&&current.lesson.questions.every((q,i)=>answerOf(q,`${k}/${i}`))){state.done[k]=true;save();updateComplete();updateProgress();toast('Çalıştığın başlık kaydedildi.');}}});
document.addEventListener('keydown',e=>{
 const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
 if(!step)return;
 const btn=e.target instanceof Element?e.target.closest('[data-option]'):null;
 if(!btn)return;
 const card=btn.closest('[data-quiz]');
 if(!card||btn.getAttribute('aria-disabled')==='true')return;
 const options=[...card.querySelectorAll('[data-option]')];
 e.preventDefault();
 options[(options.indexOf(btn)+step+options.length)%options.length].click();
});
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();$('main').focus();});
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();navigate('#');});
$('home-button').onclick=()=>navigate('#');
$('sources-button').onclick=()=>navigate('#kaynaklar');
$('menu-button').onclick=()=>{const open=document.body.classList.toggle('menu-open');$('menu-button').setAttribute('aria-expanded',open);$('scrim').hidden=!open;};
$('scrim').onclick=closeMenu;
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
$('focus-button').onclick=()=>{presentation=!presentation;document.body.classList.toggle('presentation',presentation);$('focus-button').setAttribute('aria-pressed',presentation);$('focus-button').textContent=presentation?'Normal görünüm':'Sunum görünümü';closeMenu();};
$('print-button').onclick=()=>window.print();
$('search').addEventListener('input',()=>{
 const query=$('search').value;
 if(searchOrigin===null)searchOrigin=location.hash.startsWith('#ara/')?'':(location.hash||'');
 clearTimeout(searchTimer);
 searchTimer=setTimeout(()=>{
  const target=query.trim()?'#ara/'+encodeURIComponent(query):(searchOrigin||'');
  if(!query.trim())searchOrigin=null;
  if((location.hash||'')===target){render(false);return;}
  if(history.replaceState){history.replaceState(null,'',target||location.pathname+location.search);render(false);}
  else location.hash=target||'#';
 },180);
});
$('search').addEventListener('keydown',e=>{if(e.key==='Enter'){clearTimeout(searchTimer);searchOrigin=null;navigate($('search').value.trim()?'#ara/'+encodeURIComponent($('search').value):'#');}});
$('reset-button').onclick=()=>{$('reset-dialog').showModal();};
$('cancel-reset').onclick=()=>$('reset-dialog').close();
$('confirm-reset').onclick=()=>{state={answers:{},done:{}};save();$('reset-dialog').close();render();toast('Bu tarayıcıdaki ilerleme sıfırlandı.');};
window.addEventListener('hashchange',()=>{closeMenu();if(!location.hash.startsWith('#ara/')){$('search').value='';searchOrigin=null;}render();});
render();
})();
