/* © 2026 Professor Esmael (@esmaelssz). Todos os direitos reservados. */
/* Assistente guiado: monta turma, alunos, prova e gabarito conversando, e leva até a correção. Roda offline, sem IA externa. */
const Chat=(()=>{
 let h=null,d={},iniciou=false;
 const L=()=>$('#cl'),sc=()=>{L().scrollTop=L().scrollHeight};
 function msg(t,who='bot',btns){const m=document.createElement('div');m.className='m '+who;m.innerHTML=t;
  if(btns){const b=document.createElement('div');b.className='qb';btns.forEach(([l,f])=>{const x=document.createElement('button');x.textContent=l;
   x.onclick=()=>{b.remove();msg(esc(l),'eu');h=null;f()};b.append(x)});m.append(b)}L().append(m);sc()}
 const ask=(t,fn)=>{msg(t);h=fn;setTimeout(()=>$('#ci').focus(),50)};
 function open(){$('#chat').classList.add('on');$('#fab').style.display='none';if(!iniciou){iniciou=true;msg('Oi! Eu sou o assistente do WebGabarito. Eu pergunto o que preciso e faço o resto: turma, alunos, prova, gabarito, cartões e correção. Você não precisa descobrir nenhum passo.');menu()}}
 function toggle(){const on=$('#chat').classList.toggle('on');$('#fab').style.display=on?'none':'flex';if(on)open()}
 const fechar=()=>{$('#chat').classList.remove('on');$('#fab').style.display='flex'};
 function menu(){msg('O que você precisa agora?','bot',[['🧩 Montar uma prova do zero',montar],['📸 Corrigir provas',corrigirFluxo],['📊 Ver resultados',resultados],['💾 Salvar backup',async()=>{await backup();msg('Pronto! Guarde esse arquivo. Se precisar de novo, é só pedir.');menu()}],['🧹 Terminei, finalizar e limpar',()=>{fechar();show('dados');msg('Abri a tela de backup. Lá você salva e depois limpa.');}]])}
 const SIM=[['Voltar ao menu',menu]];
 function intent(t){t=t.toLowerCase();
  if(/backup|salvar/.test(t))return backup().then(()=>menu());if(/corrig|foto|cart/.test(t))return corrigirFluxo();
  if(/result|nota|relat|m[eé]dia/.test(t))return resultados();if(/prova|gabarito|turma|aluno|montar|criar/.test(t))return montar();
  msg('Não entendi muito bem, mas posso ajudar com isto:');menu()}
 function send(e){e&&e.preventDefault&&e.preventDefault();const t=$('#ci').value.trim();if(!t)return false;$('#ci').value='';msg(esc(t),'eu');
  if(h){const f=h;h=null;f(t)}else intent(t);return false}

 /* ---- montar prova completa ---- */
 function montar(){d={};ask('Vamos montar tudo juntos. Para qual <b>turma</b> é a prova? (ex.: 2ª M01 IPI)',t=>{
  const ex=S.turmas.find(x=>x.nome.toLowerCase()===t.toLowerCase()),n=ex?S.alunos.filter(a=>a.turma===ex.id).length:0;d.nomeTurma=t;
  if(n){d.turma=ex;msg(`Achei a turma <b>${esc(ex.nome)}</b> com ${n} alunos. Vou usar ela.`);disc()}
  else ask('Agora cole a <b>lista de alunos</b>, um por linha. Pode ser <i>matrícula; nome</i> ou só o nome (eu numero). Dá para copiar direto de uma planilha.',lista)})}
 async function lista(t){const rows=t.split(/\n/).map(l=>l.trim()).filter(Boolean).map((l,i)=>{const p=l.split(/\t|;|,/).map(s=>s.trim()).filter(Boolean);
   return p.length>1&&/^\S+$/.test(p[0])?{matricula:p[0],nome:p.slice(1).join(' ')}:{matricula:String(i+1).padStart(3,'0'),nome:p.join(' ')}});
  if(!rows.length)return ask('Não consegui ler nenhum nome. Cole a lista de novo.',lista);
  const tu=d.turma||S.turmas.find(x=>x.nome.toLowerCase()===d.nomeTurma.toLowerCase())||{id:uid(),nome:d.nomeTurma,ano:new Date().getFullYear(),turno:'Matutino',obs:''};
  await DB.put('turmas',tu);for(const r of rows)await DB.put('alunos',{id:uid(),...r,turma:tu.id});await load();d.turma=tu;
  msg(`Cadastrei <b>${rows.length}</b> alunos na turma <b>${esc(tu.nome)}</b>.`);disc()}
 const disc=()=>ask('Qual a <b>disciplina</b>?',t=>{d.disciplina=t;ask('Qual o <b>título</b> da prova? (ex.: Prova do 1º Trimestre)',t=>{d.titulo=t;prof()})});
 function prof(){let p='';try{p=localStorage.getItem('prof')||''}catch{}
  if(p){d.professor=p;return nq()}ask('Seu nome para sair no cartão? (pode deixar em branco)',t=>{d.professor=t;try{localStorage.setItem('prof',t)}catch{}nq()})}
 const nq=()=>ask('Quantas <b>questões</b> tem a prova?',t=>{const q=parseInt(t);if(!(q>0&&q<=200)){msg('Digite um número entre 1 e 200.');return nq()}d.q=q;
  msg('Quantas alternativas por questão?','bot',[['5 (A a E)',()=>alt(5)],['4 (A a D)',()=>alt(4)],['3 (A a C)',()=>alt(3)]])});
 const alt=a=>{d.a=a;gabAsk()};
 const gabAsk=()=>ask(`Digite o <b>gabarito</b> em sequência: ${d.q} letras, sem espaço (ex.: ACBDE...). Use <b>X</b> para questão anulada. Se preferir, escreva <i>depois</i>.`,t=>{
  if(/^depois/i.test(t))return criar(null);const s=t.toUpperCase().replace(/[^A-EX]/g,''),ok='ABCDEX'.slice(0,d.a)+'X';
  if([...s].some(c=>!ok.includes(c)&&c!=='X'))msg(`Tem letra fora das alternativas (só A a ${'ABCDE'[d.a-1]}).`);
  else if(s.length!==d.q)msg(`Você digitou ${s.length} letras, mas a prova tem ${d.q}.`);else return criar([...s]);gabAsk()});
 async function criar(g){const n=Math.max(0,...S.provas.map(p=>+p.id.slice(6)||0))+1,p={id:'PROVA-'+String(n).padStart(3,'0'),titulo:d.titulo,disciplina:d.disciplina,turma:d.turma.id,professor:d.professor,questoes:d.q,alternativas:d.a,valor:10,media:6,gabarito:g||Array(d.q).fill('')};
  await DB.put('provas',p);await load();cur.prova=p.id;
  msg(`Pronto! Criei a <b>${esc(p.titulo)}</b> (${p.id}) para ${esc(d.turma.nome)}, com ${p.questoes} questões${g?' e o gabarito cadastrado':' (falta o gabarito)'}. Próximo passo:`,'bot',[
   ['🖨️ Gerar os cartões para imprimir',()=>{cart(p.id);fechar();msg('Abri os cartões. Clique em <b>Imprimir / Salvar PDF</b>: sai um por aluno, já com o QR do aluno.')}],
   ['📸 Já quero corrigir',()=>corrigirFluxo(p)],...SIM])}

 /* ---- corrigir ---- */
 function corrigirFluxo(p0){if(!S.provas.length)return msg('Você ainda não tem prova. Vamos montar uma?','bot',[['Sim, montar agora',montar],...SIM]);
  const go=p=>{cur.prova=p.id;if(!gabCompleto(p))return ask(`A prova <b>${esc(p.titulo)}</b> está sem gabarito completo. Digite as ${p.questoes} respostas (ex.: ACBDE...):`,t=>{
    const s=[...t.toUpperCase().replace(/[^A-EX]/g,'')];if(s.length!==p.questoes){msg(`Vieram ${s.length} letras e a prova tem ${p.questoes}.`);return go(p)}
    p.gabarito=s;DB.put('provas',p).then(()=>go(p))});
   msg('Como você vai enviar os cartões preenchidos?','bot',[['📷 Fotos contínuas (uma após a outra, com a câmera)',()=>ir('continuo')],['🗂️ Envio único (várias fotos ou PDFs de uma vez)',()=>ir('unico')]]);
   const ir=m=>{show('correcao');setModo(m);fechar();toast('Pronto, é só enviar as fotos')}};
  if(p0)return go(p0);if(S.provas.length===1)return go(S.provas[0]);
  msg('De qual prova são os cartões?','bot',S.provas.map(p=>[`${p.id} · ${p.titulo}`,()=>go(p)]))}

 /* ---- resultados ---- */
 function resultados(){const ps=S.provas.filter(p=>S.correcoes.some(c=>c.prova===p.id));
  if(!ps.length)return msg('Ainda não há provas corrigidas. Quer corrigir agora?','bot',[['Corrigir provas',corrigirFluxo],...SIM]);
  const go=p=>{const s=stats(p),crit=s.qs.filter(q=>q.pct<30).map(q=>'Q'+q.q),rec=s.cs.filter(c=>c.nota<p.media).map(c=>nomeAluno(c.aluno));
   msg(`<b>${esc(p.titulo)}</b>\n${s.n} alunos corrigidos · média ${s.m.toFixed(1)} · maior ${s.max} · menor ${s.min}\nAprovação: ${s.ap.toFixed(0)}%\n${crit.length?'Questões para rever (menos de 30% de acerto): '+crit.join(', '):'Nenhuma questão crítica.'}\n${rec.length?'Em recuperação: '+rec.map(esc).join(', '):'Ninguém em recuperação.'}`,'bot',
    [['📄 Abrir relatório completo',()=>{cur.prova=p.id;show('relatorios');fechar()}],['💾 Salvar backup agora',async()=>{await backup();menu()}],...SIM])};
  ps.length===1?go(ps[0]):msg('De qual prova?','bot',ps.map(p=>[`${p.id} · ${p.titulo}`,()=>go(p)]))}
 return{open,toggle,send,montar}})();
