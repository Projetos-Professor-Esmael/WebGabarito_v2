/* © 2026 Professor Esmael (@esmaelssz). Todos os direitos reservados. */
/* WebGabarito OMR - MVP 1.0 | tudo roda no navegador, dados em IndexedDB */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const LET='ABCDE',S={turmas:[],alunos:[],provas:[],correcoes:[]},cur={prova:null},R={};
let chart;

/* ---------- IndexedDB ---------- */
const DB={db:null,
 open(){return new Promise((ok,er)=>{const r=indexedDB.open('webgabarito',1);
  r.onupgradeneeded=()=>Object.keys(S).forEach(s=>r.result.createObjectStore(s,{keyPath:'id'}));
  r.onsuccess=()=>{this.db=r.result;ok()};r.onerror=()=>er(r.error)})},
 tx(s,m,f){return new Promise((ok,er)=>{const t=this.db.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>er(t.error)})},
 all:s=>DB.tx(s,'readonly',o=>o.getAll()),put:(s,v)=>DB.tx(s,'readwrite',o=>o.put(v)),
 del:(s,id)=>DB.tx(s,'readwrite',o=>o.delete(id)),clear:s=>DB.tx(s,'readwrite',o=>o.clear())};
async function load(){for(const k in S)S[k]=await DB.all(k)}

/* ---------- utilidades ---------- */
function toast(m){const t=$('#toast')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'toast'}));t.textContent=m;t.style.display='block';clearTimeout(t.h);t.h=setTimeout(()=>t.style.display='none',2800)}
const table=(h,rows)=>`<table><tr>${h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${typeof c==='object'&&c?c.h:esc(c)}</td>`).join('')}</tr>`).join('')||`<tr><td colspan=${h.length}>Sem dados</td></tr>`}</table>`;
const H=h=>({h});
const turma=id=>S.turmas.find(t=>t.id===id),aluno=id=>S.alunos.find(a=>a.id===id),prova=id=>S.provas.find(p=>p.id===id);
const nomeAluno=id=>aluno(id)?.nome||'(removido)';
const opts=(arr,sel,v='id',l='nome')=>arr.map(x=>`<option value="${esc(x[v])}"${x[v]===sel?' selected':''}>${esc(x[l])}</option>`).join('');
const fd=e=>{e.preventDefault();return Object.fromEntries(new FormData(e.target))};
const dl=(n,txt,t='application/json')=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+txt],{type:t}));a.download=n;a.click()};
const readFile=f=>new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.readAsText(f)});
function csv(txt){const L=txt.replace(/^\ufeff/,'').split(/\r?\n/).filter(l=>l.trim());const h=L.shift().split(/[;,]/).map(s=>s.trim().toLowerCase());
 return L.map(l=>{const c=l.split(/[;,]/);return Object.fromEntries(h.map((k,i)=>[k,(c[i]||'').trim()]))})}
const toCSV=(h,rows)=>[h,...rows].map(r=>r.map(c=>`"${String(c??'').replace(/"/g,'""')}"`).join(';')).join('\r\n');

/* ---------- navegação ---------- */
function show(n){$$('main>section').forEach(s=>s.classList.toggle('ativa',s.id===n));
 $$('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===n||(b.dataset.t==='provas'&&['gabarito','cartoes'].includes(n))));
 R[n]&&R[n]();scrollTo(0,0)}

/* ---------- correção (regra de negócio) ---------- */
// resposta: letra, '' (branco) ou '*' (marcação dupla = anulada). Gabarito 'X' = questão anulada, todos pontuam.
function corrigir(p,resp){let ac=0;p.gabarito.forEach((g,i)=>{if(g==='X'||(g&&resp[i]===g))ac++});
 const n=p.questoes;return{acertos:ac,erros:n-ac,nota:+(ac/n*p.valor).toFixed(2),pct:ac/n}}
const gabCompleto=p=>p.gabarito.length===p.questoes&&p.gabarito.every(Boolean);
function parseResp(s,p){const r=[...String(s).toUpperCase().replace(/\s/g,'')].map(c=>c==='*'?'*':LET.slice(0,p.alternativas).includes(c)?c:'');
 while(r.length<p.questoes)r.push('');return r.slice(0,p.questoes)}
async function salvarResp(p,a,respostas){
 if(!gabCompleto(p))return toast('Cadastre o gabarito completo antes de corrigir.');
 const c={id:p.id+'|'+a.id,prova:p.id,aluno:a.id,respostas,...corrigir(p,respostas),data:Date.now()};
 await DB.put('correcoes',c);S.correcoes=S.correcoes.filter(x=>x.id!==c.id).concat(c);return c}
function stats(p){const cs=S.correcoes.filter(c=>c.prova===p.id),n=cs.length,N=cs.map(c=>c.nota),m=n?N.reduce((a,b)=>a+b)/n:0;
 const qs=p.gabarito.map((g,i)=>{const d={};cs.forEach(c=>{const r=c.respostas[i]||'-';d[r]=(d[r]||0)+1});
  const ok=cs.filter(c=>g==='X'||c.respostas[i]===g).length;return{q:i+1,g,d,pct:n?ok/n*100:0}});
 return{cs,n,m,qs,dp:n?Math.sqrt(N.reduce((a,b)=>a+(b-m)**2,0)/n):0,max:n?Math.max(...N):0,min:n?Math.min(...N):0,ap:n?N.filter(x=>x>=p.media).length/n*100:0}}

/* ---------- Início ---------- */
R.dashboard=()=>{const cs=S.correcoes,m=cs.length?cs.reduce((a,c)=>a+c.pct,0)/cs.length*10:0;
 $('#dashboard').innerHTML=`<div class="cards">${[['Provas',S.provas.length],['Turmas',S.turmas.length],['Alunos',S.alunos.length],['Correções',cs.length],['Média geral (0-10)',m.toFixed(1)]].map(([t,v])=>`<div class="card"><small>${t}</small><b>${v}</b></div>`).join('')}</div>
 <div class="box"><h3>Comece por aqui</h3><ol><li>Cadastre a <b>turma</b> e os <b>alunos</b> (ou importe CSV).</li><li>Crie a <b>prova</b> e preencha o <b>gabarito</b>.</li><li>Imprima os <b>cartões</b> (um por aluno, com QR Code).</li><li>Lance as respostas em <b>Correção</b> e veja os <b>Relatórios</b>.</li></ol></div>
 <div class="box"><h3>Últimas correções</h3>${table(['Data','Prova','Aluno','Nota'],cs.slice().sort((a,b)=>b.data-a.data).slice(0,8).map(c=>[new Date(c.data).toLocaleString('pt-BR'),c.prova,nomeAluno(c.aluno),c.nota]))}</div>`}

/* ---------- Turmas e Alunos ---------- */
R.turmas=()=>{$('#turmas').innerHTML=`
 <div class="box"><h3>Nova turma</h3><form onsubmit="addTurma(event)">
  <label>Nome<input name=nome required placeholder="1º IPI"></label><label>Ano<input name=ano type=number value=${new Date().getFullYear()}></label>
  <label>Turno<select name=turno><option>Matutino<option>Vespertino<option>Noturno</select></label><label>Observações<input name=obs></label><button class=p>Salvar</button></form>
  ${table(['Turma','Ano','Turno','Alunos',''],S.turmas.map(t=>[t.nome,t.ano,t.turno,S.alunos.filter(a=>a.turma===t.id).length,H(`<button class=d onclick="rm('turmas','${t.id}')">Excluir</button>`)]))}</div>
 <div class="box"><h3>Novo aluno</h3><form onsubmit="addAluno(event)">
  <label>Matrícula<input name=matricula required></label><label>Nome<input name=nome required></label>
  <label>Turma<select name=turma required>${opts(S.turmas)}</select></label><button class=p>Salvar</button></form>
  <div class=row><label>Importar alunos (CSV, JSON)<input type=file accept=".csv,.json" onchange="impAlunos(this.files[0])"></label>
  <button class=s onclick="expAlunos()">Exportar CSV</button></div>
  ${table(['Matrícula','Nome','Turma',''],S.alunos.map(a=>[a.matricula,a.nome,turma(a.turma)?.nome,H(`<button class=d onclick="rm('alunos','${a.id}')">Excluir</button>`)]))}</div>`};
async function addTurma(e){const f=fd(e);await DB.put('turmas',{id:uid(),...f});await load();R.turmas();toast('Turma salva')}
async function addAluno(e){if(!S.turmas.length)return toast('Cadastre uma turma primeiro');const f=fd(e);
 if(S.alunos.some(a=>a.turma===f.turma&&a.matricula===f.matricula))return toast('Matrícula já existe nesta turma');
 await DB.put('alunos',{id:uid(),...f});await load();R.turmas();toast('Aluno salvo')}
async function rm(store,id){if(!confirm('Excluir? Esta ação não pode ser desfeita.'))return;await DB.del(store,id);
 if(store==='provas')for(const c of S.correcoes.filter(c=>c.prova===id))await DB.del('correcoes',c.id);
 await load();const a=$('main>section.ativa').id;R[a]&&R[a]()}
async function impAlunos(f){if(!f)return;const t=await readFile(f);let rows;try{rows=f.name.endsWith('.json')?JSON.parse(t):csv(t)}catch{return toast('Arquivo inválido')}
 let n=0;for(const r of rows){if(!r.matricula||!r.nome)continue;const nt=String(r.turma||'').trim();
  let tu=S.turmas.find(x=>x.nome.toLowerCase()===nt.toLowerCase());
  if(!tu){tu={id:uid(),nome:nt||'Sem turma',ano:new Date().getFullYear(),turno:'Matutino',obs:''};await DB.put('turmas',tu);S.turmas.push(tu)}
  if(S.alunos.some(a=>a.turma===tu.id&&a.matricula==r.matricula))continue;
  const a={id:uid(),matricula:String(r.matricula),nome:r.nome,turma:tu.id};await DB.put('alunos',a);S.alunos.push(a);n++}
 await load();R.turmas();toast(n+' alunos importados')}
const expAlunos=()=>dl('alunos.csv',toCSV(['matricula','nome','turma'],S.alunos.map(a=>[a.matricula,a.nome,turma(a.turma)?.nome])),'text/csv');

/* ---------- Provas ---------- */
R.provas=()=>{$('#provas').innerHTML=`<div class="box"><h3>Nova prova</h3><form onsubmit="addProva(event)">
 <label>Título<input name=titulo required></label><label>Disciplina<input name=disciplina required></label>
 <label>Turma<select name=turma required>${opts(S.turmas)}</select></label><label>Professor<input name=professor></label>
 <label>Questões<input name=questoes type=number min=1 max=200 value=20 required style="width:80px"></label>
 <label>Alternativas<select name=alternativas><option value=5>5 (A-E)<option value=4>4 (A-D)<option value=3>3 (A-C)</select></label>
 <label>Valor<input name=valor type=number step=.5 value=10 style="width:70px"></label><label>Média<input name=media type=number step=.5 value=6 style="width:70px"></label>
 <button class=p>Criar prova</button></form>
 <div class=row><label>Importar provas (JSON)<input type=file accept=".json" onchange="impProvas(this.files[0])"></label><button class=s onclick="dl('provas.json',JSON.stringify(S.provas,null,1))">Exportar JSON</button></div></div>
 <div class=box>${table(['Código','Título','Disciplina','Turma','Questões','Gabarito',''],S.provas.map(p=>[p.id,p.titulo,p.disciplina,turma(p.turma)?.nome,p.questoes,H(gabCompleto(p)?'<span class=ok>✔ completo</span>':'<span class=err>pendente</span>'),
 H(`<button class=s onclick="gab('${p.id}')">Gabarito</button> <button class=s onclick="cart('${p.id}')">Cartões</button> <button class=d onclick="rm('provas','${p.id}')">Excluir</button>`)]))}</div>`};
async function addProva(e){const f=fd(e);if(!S.turmas.length)return toast('Cadastre uma turma primeiro');
 const n=Math.max(0,...S.provas.map(p=>+p.id.slice(6)||0))+1;
 await DB.put('provas',{...f,id:'PROVA-'+String(n).padStart(3,'0'),questoes:+f.questoes,alternativas:+f.alternativas,valor:+f.valor||10,media:+f.media||6,gabarito:Array(+f.questoes).fill('')});
 await load();R.provas();toast('Prova criada. Agora cadastre o gabarito.')}
async function impProvas(f){if(!f)return;try{const a=JSON.parse(await readFile(f));for(const p of a){if(!p.id||!p.questoes)throw 0;await DB.put('provas',p)}await load();R.provas();toast('Provas importadas')}catch{toast('JSON inválido')}}

/* ---------- Gabarito ---------- */
const gab=id=>{cur.prova=id;show('gabarito')};
R.gabarito=()=>{const p=prova(cur.prova);$('#gabarito').innerHTML=`<div class=box><h3>Gabarito: ${esc(p.titulo)} (${p.id})</h3>
 <div class=row><label>Preenchimento rápido (ex.: ACBDE...)<input id=gq style="width:320px" placeholder="uma letra por questão"></label>
 <button class=s onclick="gabRapido()">Aplicar</button><label>Importar (JSON/CSV)<input type=file accept=".json,.csv" onchange="impGab(this.files[0])"></label></div>
 <table class=gab>${p.gabarito.map((g,i)=>`<tr><td><b>${String(i+1).padStart(2,'0')}</b></td><td>${[...LET.slice(0,p.alternativas),'X'].map(l=>`<label><input type=radio name=g${i} value=${l}${g===l?' checked':''}>${l==='X'?'Anulada':l}</label>`).join('')}</td></tr>`).join('')}</table>
 <div class=row><button class=p onclick="salvarGab()">Salvar gabarito</button><button class=s onclick="show('provas')">Voltar</button><button class=s onclick="dl('gabarito-${p.id}.json',JSON.stringify(Object.fromEntries(prova('${p.id}').gabarito.map((g,i)=>[i+1,g])),null,1))">Exportar JSON</button></div></div>`};
function gabRapido(){const p=prova(cur.prova),s=$('#gq').value.toUpperCase().replace(/[^A-EX]/g,'');
 [...s].slice(0,p.questoes).forEach((l,i)=>{const r=$(`input[name=g${i}][value=${l}]`);if(r)r.checked=true})}
async function salvarGab(){const p=prova(cur.prova);p.gabarito=p.gabarito.map((_,i)=>$(`input[name=g${i}]:checked`)?.value||'');
 await DB.put('provas',p);toast(gabCompleto(p)?'Gabarito salvo':'Salvo, mas há questões sem resposta')}
async function impGab(f){if(!f)return;const t=await readFile(f),p=prova(cur.prova);let m={};
 try{if(f.name.endsWith('.json'))m=JSON.parse(t);else csv('q,r\n'+t.replace(/^q.*\n/i,'')).forEach(r=>m[r.q]=r.r)}catch{return toast('Arquivo inválido')}
 const g=Array.isArray(m)?m:p.gabarito.map((_,i)=>m[i+1]||'');p.gabarito=g.map(x=>String(x).toUpperCase()).slice(0,p.questoes);
 while(p.gabarito.length<p.questoes)p.gabarito.push('');await DB.put('provas',p);R.gabarito();toast('Gabarito importado')}

/* ---------- Cartão OMR (geometria em mm, A4) ---------- */
// Marcadores 8x8 mm nos 4 cantos; 15 questões por coluna; 3 colunas; 45 questões por página.
function cardSVG(p,a,pg){
 const N=p.questoes,A=p.alternativas,ini=pg*45,fim=Math.min(N,ini+45),tu=turma(p.turma);
 const qr=qrcode(0,'M');qr.addData(JSON.stringify({prova:p.id,matricula:a?a.matricula:'',pagina:pg+1,questoes:N,alternativas:A}));qr.make();
 const m=qr.getModuleCount(),cs=30/m;let d='';
 for(let r=0;r<m;r++)for(let c=0;c<m;c++)if(qr.isDark(r,c))d+=`M${(165+c*cs).toFixed(2)} ${(20+r*cs).toFixed(2)}h${cs.toFixed(2)}v${cs.toFixed(2)}h-${cs.toFixed(2)}z`;
 const T=(x,y,z,t,x2='',w='')=>`<text x="${x}" y="${y}" font-size="${z}" ${x2}${w}>${esc(t)}</text>`;
 let s=`<svg viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" font-family="Arial,sans-serif"><rect width="210" height="297" fill="#fff"/>`;
 [[8,8],[194,8],[8,281],[194,281]].forEach(([x,y])=>s+=`<rect x="${x}" y="${y}" width="8" height="8"/>`);
 s+=`<path d="${d}"/>`+T(22,24,6,p.titulo,'','font-weight="bold" ')+T(22,32,3.6,`${p.disciplina}  |  Turma: ${tu?.nome||''}  |  Prof.: ${p.professor||''}`)
  +T(22,46,3.6,'Aluno: '+(a?a.nome:''))+`<line x1="34" y1="47" x2="150" y2="47" stroke="#000" stroke-width=".3"/>`
  +T(22,56,3.6,'Matrícula: '+(a?a.matricula:''))+`<line x1="42" y1="57" x2="90" y2="57" stroke="#000" stroke-width=".3"/>`+T(100,56,3.6,'Data: ____/____/______')
  +T(22,68,3,`${p.id}  |  Página ${pg+1}/${Math.ceil(N/45)}  |  ${N} questões`)+T(22,76,3,'Preencha totalmente a bolha com caneta azul ou preta. Não rasure. Uma só marcação por questão.');
 for(let c=0;c<3&&ini+c*15<fim;c++){const x0=18+c*62;
  for(let k=0;k<A;k++)s+=T(x0+12+k*8,90,3.4,LET[k],'text-anchor="middle" ','font-weight="bold" ');
  for(let r=0;r<15&&ini+c*15+r<fim;r++){const q=ini+c*15+r,y=98+r*11;
   s+=T(x0+8,y+1.2,3.6,String(q+1).padStart(2,'0'),'text-anchor="end" ','font-weight="bold" ');
   for(let k=0;k<A;k++)s+=`<circle cx="${x0+12+k*8}" cy="${y}" r="2.6" fill="none" stroke="#000" stroke-width=".35"/>`}}
 return s+`<text x="105" y="276" font-size="2.5" fill="#8a8a8a" text-anchor="middle">Desenvolvido por Professor Esmael · @esmaelssz · cópia, venda ou uso sem autorização são proibidos</text></svg>`}
const cart=id=>{cur.prova=id;show('cartoes')};
R.cartoes=()=>{const p=prova(cur.prova);$('#cartoes').innerHTML=`<div class="box noprint"><h3>Cartões: ${esc(p.titulo)}</h3><div class=row>
 <label>Modo<select id=cm onchange="folhas()"><option value=ind>Um por aluno da turma (QR identifica o aluno)<option value=br>Em branco (um modelo)</select></label>
 <button class=p onclick="print()">Imprimir / Salvar PDF</button><button class=s onclick="show('provas')">Voltar</button></div>
 <small>Na janela de impressão: A4, escala 100%, margens nenhuma, desmarque "cabeçalhos e rodapés".</small></div><div id=fl></div>`;folhas()};
function folhas(){const p=prova(cur.prova),pgs=Math.ceil(p.questoes/45);
 const al=$('#cm').value==='ind'?S.alunos.filter(a=>a.turma===p.turma).sort((a,b)=>a.nome.localeCompare(b.nome)):[null];
 $('#fl').innerHTML=(al.length?al:[null]).map(a=>Array.from({length:pgs},(_,i)=>`<div class=folha>${cardSVG(p,a,i)}</div>`).join('')).join('')}

/* ---------- Correção ---------- */
R.correcao=()=>{const p=prova(cur.prova)||S.provas[0];if(p)cur.prova=p.id;
 $('#correcao').innerHTML=`<div class=box><h3>Leitura automática (foto ou PDF)</h3>
 <p>Envie uma ou várias fotos (JPG, PNG, WEBP) ou PDFs de cartões preenchidos. No celular, o seletor abre a câmera. Enquadre a folha inteira, com os 4 quadrados pretos visíveis.</p>
 <input type=file multiple accept="image/*,.pdf,application/pdf" onchange="lerArquivos(this.files)"><div id=omr-res></div></div>
 <div class=box><h3>Correção</h3><div class=row><label>Prova<select onchange="cur.prova=this.value;R.correcao()">${S.provas.map(x=>`<option value="${x.id}"${p&&x.id===p.id?' selected':''}>${esc(x.id+' - '+x.titulo)}</option>`).join('')}</select></label>
 ${p?`<label>Importar respostas (CSV: matricula,respostas)<input type=file accept=".csv" onchange="impResp(this.files[0])"></label>`:''}</div>
 ${p?`<p>Digite as respostas de cada aluno em sequência (<b>ABCDE...</b>). Use <b>.</b> para branco e <b>*</b> para marcação dupla. ${gabCompleto(p)?'':'<span class=warn>Gabarito incompleto</span>'}</p>
 ${table(['Matrícula','Aluno','Respostas','Acertos','Nota'],S.alunos.filter(a=>a.turma===p.turma).sort((a,b)=>a.nome.localeCompare(b.nome)).map(a=>{const c=S.correcoes.find(x=>x.id===p.id+'|'+a.id);
  return[a.matricula,a.nome,H(`<input id="r-${a.id}" style="width:min(420px,60vw);font-family:monospace;text-transform:uppercase" value="${c?c.respostas.map(r=>r||'.').join(''):''}" onchange="lancar('${a.id}')">`),H(`<span id="ac-${a.id}">${c?c.acertos+'/'+p.questoes:'-'}</span>`),H(`<b id="nt-${a.id}">${c?c.nota:'-'}</b>`)]}))}`:'<p>Cadastre uma prova primeiro.</p>'}</div>`};
async function lancar(aid){const p=prova(cur.prova),a=aluno(aid),c=await salvarResp(p,a,parseResp($('#r-'+aid).value,p));if(!c)return;
 $('#ac-'+aid).textContent=c.acertos+'/'+p.questoes;$('#nt-'+aid).textContent=c.nota;$('#r-'+aid).value=c.respostas.map(r=>r||'.').join('')}
async function impResp(f){if(!f)return;const p=prova(cur.prova);let n=0;
 for(const r of csv(await readFile(f))){const a=S.alunos.find(x=>x.turma===p.turma&&x.matricula===r.matricula);if(a&&await salvarResp(p,a,parseResp(r.respostas,p)))n++}
 R.correcao();toast(n+' alunos corrigidos')}

/* ---------- Leitura óptica: arquivos -> revisão -> gravação ---------- */
const OQ=[];
async function arquivoParaImagens(f){
 if(/\.pdf$/i.test(f.name)||f.type==='application/pdf'){pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';
  const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise,out=[];
  for(let i=1;i<=pdf.numPages;i++){const pg=await pdf.getPage(i),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:2000/Math.max(v0.width,v0.height)}),c=document.createElement('canvas');
   c.width=v.width;c.height=v.height;await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;out.push(c.getContext('2d').getImageData(0,0,c.width,c.height))}
  return out}
 const img=await createImageBitmap(f),k=Math.min(1,2400/Math.max(img.width,img.height)),c=document.createElement('canvas');
 c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);const x=c.getContext('2d');x.drawImage(img,0,0,c.width,c.height);return[x.getImageData(0,0,c.width,c.height)]}
async function lerArquivos(files){OQ.length=0;const box=$('#omr-res');
 for(const f of files){box.textContent=`Lendo ${f.name}... (${OQ.length} lidos)`;await new Promise(r=>setTimeout(r,20));
  try{for(const im of await arquivoParaImagens(f)){OQ.push({nome:f.name,...OMR.ler(im)});await new Promise(r=>setTimeout(r))}}
  catch(e){OQ.push({nome:f.name,erro:'Não foi possível abrir o arquivo'})}}
 renderOQ()}
function renderOQ(){const rows=OQ.map((o,i)=>{
 if(o.erro)return[o.nome,H('<span class=err>'+esc(o.erro)+'</span>'),'','',''];
 const p=prova(o.qr.prova);if(!p)return[o.nome,H('<span class=err>Prova '+esc(o.qr.prova)+' não existe neste navegador (importe a prova)</span>'),'','',''];
 const al=S.alunos.filter(a=>a.turma===p.turma),sel=al.find(a=>a.matricula===o.qr.matricula);o.p=p;
 return[o.nome+(o.qr.pagina>1||p.questoes>45?' (pág. '+o.qr.pagina+')':''),H(`<select id=oa${i}><option value="">Selecione o aluno</option>${opts(al,sel?.id)}</select>`),
  H(`<input id=or${i} style="width:min(380px,55vw);font-family:monospace;text-transform:uppercase" value="${o.respostas.slice(o.ini,o.fim).map(r=>r||'.').join('')}">`),
  H(o.duvidas.length?'<span class=warn>conferir Q'+o.duvidas.join(', Q')+'</span>':'<span class=ok>ok</span>'),H(`<button class=p id=ob${i} onclick="salvarOQ(${i})">Gravar</button>`)]});
 $('#omr-res').innerHTML=`<p>Confira as respostas lidas (<b>.</b> = branco, <b>*</b> = marcação dupla) e grave.</p>`+table(['Arquivo','Aluno','Respostas lidas','Situação',''],rows)+(OQ.some(o=>o.p)?'<div class=row><button class=p onclick="salvarTodosOQ()">Gravar todos</button></div>':'')}
async function salvarOQ(i){const o=OQ[i],p=o.p,a=aluno($('#oa'+i).value);if(!a)return toast('Selecione o aluno');
 const ex=S.correcoes.find(c=>c.id===p.id+'|'+a.id),base=ex?ex.respostas.slice():Array(p.questoes).fill(''),n=o.fim-o.ini,
  s=parseResp($('#or'+i).value,{questoes:n,alternativas:p.alternativas});base.splice(o.ini,n,...s);
 if(await salvarResp(p,a,base)){const b=$('#ob'+i);b.textContent='✔ Gravado';b.disabled=true;o.salvo=true;return true}}
async function salvarTodosOQ(){let n=0;for(let i=0;i<OQ.length;i++)if(OQ[i].p&&!OQ[i].salvo&&$('#oa'+i).value&&await salvarOQ(i))n++;toast(n+' cartões gravados')}

/* ---------- Relatórios ---------- */
R.relatorios=()=>{const p=prova(cur.prova)||S.provas[0];if(p)cur.prova=p.id;
 if(!p){$('#relatorios').innerHTML='<div class=box>Cadastre uma prova.</div>';return}
 const st=stats(p),al=st.cs.map(c=>aluno(c.aluno)).filter(Boolean);
 $('#relatorios').innerHTML=`<div class="box noprint"><div class=row><label>Prova<select onchange="cur.prova=this.value;R.relatorios()">${S.provas.map(x=>`<option value="${x.id}"${x.id===p.id?' selected':''}>${esc(x.id+' - '+x.titulo)}</option>`).join('')}</select></label>
  <button class=s onclick="print()">Imprimir / PDF</button><button class=s onclick="expRel()">Exportar CSV</button></div></div>
 <h2>${esc(p.titulo)} (${p.id})</h2>
 <div class=cards>${[['Alunos',st.n],['Média',st.m.toFixed(2)],['Maior nota',st.max],['Menor nota',st.min],['Desvio padrão',st.dp.toFixed(2)],['Aprovação',st.ap.toFixed(0)+'%']].map(([t,v])=>`<div class=card><small>${t}</small><b>${v}</b></div>`).join('')}</div>
 <div class=box><h3>Notas da turma</h3>${table(['Aluno','Acertos','Nota','Situação'],st.cs.slice().sort((a,b)=>b.nota-a.nota).map(c=>[nomeAluno(c.aluno),c.acertos+'/'+p.questoes,c.nota,H(c.nota>=p.media?'<span class=ok>Aprovado</span>':'<span class=err>Recuperação</span>')]))}</div>
 <div class="box"><h3>Distribuição das notas</h3><canvas id=ch height=90></canvas></div>
 <div class=box><h3>Estatística por questão</h3>${table(['Q','Gab.','% acerto',...LET.slice(0,p.alternativas).split(''),'Branco/Nula'],st.qs.map(q=>[q.q,q.g,H(q.pct<30&&st.n?`<span class=warn>⚠ ${q.pct.toFixed(0)}% revisar</span>`:q.pct.toFixed(0)+'%'),...LET.slice(0,p.alternativas).split('').map(l=>st.n?((q.d[l]||0)/st.n*100).toFixed(0)+'%':'-'),st.n?(((q.d['-']||0)+(q.d['*']||0))/st.n*100).toFixed(0)+'%':'-']))}</div>
 <div class=box><h3>Relatório completo</h3>${table(['Aluno',...st.qs.map(q=>'Q'+q.q)],st.cs.map(c=>[nomeAluno(c.aluno),...c.respostas.map((r,i)=>H(`<span class="${st.qs[i].g==='X'||r===st.qs[i].g?'ok':'err'}">${r||'-'}</span>`))]))}</div>
 <div class="box noprint"><h3>Auditoria individual</h3><select onchange="audit(this.value)"><option value="">Escolha o aluno</option>${opts(al)}</select><div id=au></div></div>`;
 if(chart)chart.destroy();const b=[0,0,0,0,0];st.cs.forEach(c=>b[Math.min(4,Math.floor(c.pct*5))]++);
 chart=new Chart($('#ch'),{type:'bar',data:{labels:['0-2','2-4','4-6','6-8','8-10'],datasets:[{label:'Alunos',data:b,backgroundColor:'#2457d6'}]},options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{precision:0}}}}})};
function audit(id){const p=prova(cur.prova),c=S.correcoes.find(x=>x.id===p.id+'|'+id);
 $('#au').innerHTML=c?table(['Questão','Marcada','Gabarito',''],c.respostas.map((r,i)=>[i+1,r||'-',p.gabarito[i],H(p.gabarito[i]==='X'||r===p.gabarito[i]?'✅':'❌')])):''}
function expRel(){const p=prova(cur.prova);dl(`resultados-${p.id}.csv`,toCSV(['matricula','aluno','acertos','erros','nota',...p.gabarito.map((_,i)=>'Q'+(i+1))],
 S.correcoes.filter(c=>c.prova===p.id).map(c=>[aluno(c.aluno)?.matricula,nomeAluno(c.aluno),c.acertos,c.erros,c.nota,...c.respostas])),'text/csv')}

/* ---------- Dados, backup e tema ---------- */
R.dados=()=>{$('#dados').innerHTML=`<div class=box><h3>Backup completo</h3><p>Guarde o arquivo em local seguro: os dados ficam apenas neste navegador.</p>
 <div class=row><button class=p onclick="dl('backup.json',JSON.stringify(S))">Baixar backup.json</button>
 <label>Restaurar backup<input type=file accept=".json" onchange="restaurar(this.files[0])"></label></div></div>
 <div class=box><h3>Tema</h3><button class=s onclick="tema()">Alternar claro/escuro</button></div>`};
async function restaurar(f){if(!f||!confirm('Isto substitui TODOS os dados atuais. Continuar?'))return;
 try{const b=JSON.parse(await readFile(f));for(const k in S){await DB.clear(k);for(const v of b[k]||[])await DB.put(k,v)}await load();show('dashboard');toast('Backup restaurado')}catch{toast('Backup inválido')}}
function tema(){const t=document.documentElement.dataset.tema==='dark'?'light':'dark';document.documentElement.dataset.tema=t;try{localStorage.setItem('tema',t)}catch{}}

/* ---------- início ---------- */
(async()=>{try{document.documentElement.dataset.tema=localStorage.getItem('tema')||'light'}catch{}
 $$('nav button').forEach(b=>b.onclick=()=>show(b.dataset.t));await DB.open();await load();show('dashboard')})();
