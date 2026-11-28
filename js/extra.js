/* © 2026 Professor Esmael (@esmaelssz). Todos os direitos reservados. */
/* Camada v2: visual humanizado, modo de envio (contínuo/único), cartão anexado, backup. Sobrescreve funções de app.js. */
const ic=n=>`<svg class="ic"><use href="#i-${n}"/></svg>`;
let modo=null;const OQ2=OQ;

/* ---------- backup no aparelho ---------- */
const hoje=()=>new Date().toISOString().slice(0,10);
function bkUI(){const t=(()=>{try{return localStorage.getItem('lastbk')}catch{return null}})(),el=$('#bk');if(!el)return;
 el.className=(DB.sujo?'sujo ':'')+'noprint';
 el.innerHTML=`<span>${DB.sujo?'⚠️ Há dados novos sem backup.':'🛟 Backup em dia.'} Os dados ficam só neste navegador e são apagados ao finalizar. ${t?'Último backup: '+new Date(+t).toLocaleString('pt-BR')+'.':''}</span><button class="${DB.sujo?'p':'s'}" onclick="backup()">${ic('save')}Salvar backup no aparelho</button>`}
async function backup(){const t=JSON.stringify({...S,_origem:'WebGabarito · Professor Esmael · @esmaelssz · © 2026'}),n=`backup-webgabarito-${hoje()}.json`,f=new File([t],n,{type:'application/json'});
 try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:n});return okBk()}}catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=n;a.click();okBk();toast('Backup salvo na pasta Downloads')}
function okBk(){DB.sujo=false;try{localStorage.setItem('lastbk',Date.now())}catch{}bkUI()}
['put','del','clear'].forEach(k=>{const f=DB[k];DB[k]=(...a)=>{DB.sujo=true;setTimeout(bkUI);return f(...a)}});
addEventListener('beforeunload',e=>{if(DB.sujo&&(S.correcoes.length||S.provas.length)){e.preventDefault();e.returnValue=''}});
const _show=show;show=n=>{if(n==='correcao')modo=null;document.body.dataset.tela=n;_show(n);bkUI()};
async function finalizar(){if(!confirm('Vou baixar o backup e depois apagar TODOS os dados deste navegador. Continuar?'))return;
 await backup();if(DB.sujo&&!confirm('Você conseguiu salvar o arquivo de backup? Só então apague.'))return;
 for(const k in S)await DB.clear(k);await load();DB.sujo=false;show('dashboard');toast('Tudo limpo. Bom descanso!')}
R.dados=()=>{$('#dados').innerHTML=`<h2>Backup e limpeza</h2><div class=box><h3>${ic('save')} Salvar no aparelho</h3>
 <p>Seus turmas, provas, notas e as fotos dos cartões ficam <b>apenas neste navegador</b> e serão apagados ao final do processo. Antes de fechar, salve o backup: no computador ele vai para <i>Downloads</i>; no celular abre o menu de compartilhar (escolha Arquivos ou Drive).</p>
 <div class=row><button class=p onclick="backup()">${ic('save')}Salvar backup agora</button>
 <label>Restaurar um backup<input type=file accept=".json" onchange="restaurar(this.files[0])"></label></div></div>
 <div class=box><h3>Terminou tudo?</h3><p>Salva o backup e depois limpa o navegador.</p><button class=s onclick="finalizar()">Finalizar e limpar</button></div>`};

/* ---------- início ---------- */
R.dashboard=()=>{const cs=S.correcoes,m=cs.length?cs.reduce((a,c)=>a+c.pct,0)/cs.length*10:0,hr=new Date().getHours();
 $('#dashboard').innerHTML=`<div class=hero><div><h2>${hr<12?'Bom dia':hr<18?'Boa tarde':'Boa noite'}, professor(a)!</h2>
 <p>Vamos tirar essa pilha de provas da sua mesa? Eu guio cada passo, é só conversar ou clicar.</p>
 <div class=row><button class=p onclick="Chat.open()">${ic('chat')}Falar com o assistente</button><button class=s onclick="show('correcao')">${ic('camera')}Corrigir provas</button></div></div><img src="assets/hero.svg" alt=""></div>
 <div class=cards>${[['users','Turmas',S.turmas.length],['users','Alunos',S.alunos.length],['file','Provas',S.provas.length],['camera','Correções',cs.length],['chart','Média geral',m.toFixed(1)]].map(([i,t,v])=>`<div class=card><small>${ic(i)}${t}</small><b>${v}</b></div>`).join('')}</div>
 <div class=box><h3>Últimas correções</h3>${table(['Quando','Prova','Aluno','Nota',''],cs.slice().sort((a,b)=>b.data-a.data).slice(0,8).map(c=>[new Date(c.data).toLocaleString('pt-BR'),c.prova,nomeAluno(c.aluno),c.nota,H(c.fotos?`<button class=s onclick="verCartao('${c.id}')">${ic('img')}Ver cartão</button>`:'')]))}</div>`};

/* ---------- ver cartão anexado ---------- */
function modal(h){document.getElementById('md')?.remove();const m=document.createElement('div');m.id='md';m.onclick=e=>{if(e.target===m)m.remove()};
 m.innerHTML=`<div>${h}<div class=row><button class=s onclick="this.closest('#md').remove()">Fechar</button></div></div>`;document.body.append(m)}
function verCartao(id){const c=S.correcoes.find(x=>x.id===id),p=prova(c.prova);if(!c.fotos)return toast('Este lançamento não tem foto (foi digitado)');
 modal(`<h3>${esc(nomeAluno(c.aluno))} · ${esc(p.titulo)}</h3><p>Nota <b>${c.nota}</b> (${c.acertos}/${p.questoes} acertos). Foto enviada para correção:</p>
 ${Object.keys(c.fotos).sort().map(k=>`<img src="${c.fotos[k]}" alt="Cartão enviado, página ${k}">`).join('<br><br>')}
 <div class=gq>${c.respostas.map((r,i)=>`<span class="${p.gabarito[i]==='X'||r===p.gabarito[i]?'ok':'err'}">${i+1}: ${r||'-'} ${p.gabarito[i]==='X'||r===p.gabarito[i]?'✔':'✘ ('+p.gabarito[i]+')'}</span>`).join('')}</div>`)}
const _rel=R.relatorios;R.relatorios=()=>{_rel();const p=prova(cur.prova);if(!p)return;const cs=S.correcoes.filter(c=>c.prova===p.id&&c.fotos);
 if(cs.length)$('#relatorios').insertAdjacentHTML('beforeend',`<div class="box noprint"><h3>${ic('img')} Cartões enviados</h3>${table(['Aluno','Nota',''],cs.map(c=>[nomeAluno(c.aluno),c.nota,H(`<button class=s onclick="verCartao('${c.id}')">Ver cartão</button>`)]))}</div>`)};

/* ---------- gravação com foto ---------- */
salvarResp=async function(p,a,respostas,fotos){if(!gabCompleto(p))return toast('Cadastre o gabarito completo antes de corrigir.');
 const ex=S.correcoes.find(x=>x.id===p.id+'|'+a.id),c={id:p.id+'|'+a.id,prova:p.id,aluno:a.id,respostas,...corrigir(p,respostas),fotos:fotos||ex?.fotos,data:Date.now()};
 await DB.put('correcoes',c);S.correcoes=S.correcoes.filter(x=>x.id!==c.id).concat(c);return c};
function thumb(im){const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').putImageData(im,0,0);
 const k=Math.min(1,1100/Math.max(im.width,im.height)),t=document.createElement('canvas');t.width=Math.round(im.width*k);t.height=Math.round(im.height*k);
 t.getContext('2d').drawImage(c,0,0,t.width,t.height);return t.toDataURL('image/jpeg',.6)}
function prep(o){if(o.erro)return;o.p=prova(o.qr.prova);if(!o.p)return o.erro='Prova '+o.qr.prova+' não existe neste navegador (importe a prova ou restaure o backup)';
 if(o.qr.questoes!==o.p.questoes)return o.erro='Este cartão não bate com a prova cadastrada (número de questões diferente)';
 o.al=S.alunos.find(a=>a.turma===o.p.turma&&a.matricula===o.qr.matricula)}
async function gravarItem(o,a,str){const p=o.p,ex=S.correcoes.find(c=>c.id===p.id+'|'+a.id),base=ex?ex.respostas.slice():Array(p.questoes).fill(''),n=o.fim-o.ini;
 base.splice(o.ini,n,...parseResp(str,{questoes:n,alternativas:p.alternativas}).slice(0,n));
 const c=await salvarResp(p,a,base,{...(ex?.fotos||{}),[o.qr.pagina]:o.thumb});if(c)o.salvo=c;return c}
async function lerArquivos(files){const box=$('#omr-res');
 for(const f of files){box.insertAdjacentHTML('afterbegin',`<p>⏳ Lendo ${esc(f.name)}...</p>`);await new Promise(r=>setTimeout(r,30));
  try{for(const im of await arquivoParaImagens(f)){const o={nome:f.name,...OMR.ler(im)};if(!o.erro){o.thumb=thumb(im);prep(o);
    if(!o.erro&&o.al&&!o.duvidas.length&&gabCompleto(o.p))await gravarItem(o,o.al,o.respostas.slice(o.ini,o.fim).map(r=>r||'.').join(''))}
   OQ.push(o);await new Promise(r=>setTimeout(r))}}
  catch(e){OQ.push({nome:f.name,erro:'Não foi possível abrir o arquivo'})}}
 renderOQ()}
function renderOQ(){const rows=OQ.map((o,i)=>{
 if(o.erro)return[o.nome,H('<span class=err>'+esc(o.erro)+'</span>'),'','',''];
 if(o.salvo){const c=o.salvo;return[o.nome,nomeAluno(c.aluno),H(`<b>Nota ${c.nota}</b> (${c.acertos}/${o.p.questoes})`),H('<span class=ok>✔ gravado</span>'),H(`<button class=s onclick="verCartao('${c.id}')">Ver cartão</button>`)]}
 const al=S.alunos.filter(a=>a.turma===o.p.turma);
 return[o.nome,H(`<select id=oa${i}><option value="">Selecione o aluno</option>${opts(al,o.al?.id)}</select>`),
  H(`<input id=or${i} style="width:min(360px,55vw);font-family:monospace;text-transform:uppercase" value="${o.respostas.slice(o.ini,o.fim).map(r=>r||'.').join('')}">`),
  H(o.duvidas.length?'<span class=warn>conferir Q'+o.duvidas.join(', Q')+'</span>':!gabCompleto(o.p)?'<span class=warn>sem gabarito</span>':'<span class=warn>escolha o aluno</span>'),
  H(`<button class=p onclick="salvarOQ(${i})">Gravar</button>`)]});
 $('#omr-res').innerHTML=OQ.length?`<p>Os cartões lidos com segurança já foram gravados. Os marcados em amarelo precisam da sua conferência (<b>.</b> = branco, <b>*</b> = dupla marcação).</p>`+table(['Arquivo','Aluno','Respostas / nota','Situação',''],rows.reverse())+`<div class=row><button class=s onclick="OQ.length=0;renderOQ()">Limpar lista</button></div>`:''}
async function salvarOQ(i){const o=OQ[i],a=aluno($('#oa'+i).value);if(!a)return toast('Selecione o aluno');
 if(await gravarItem(o,a,$('#or'+i).value)){renderOQ()}}
async function salvarTodosOQ(){for(let i=0;i<OQ.length;i++)if(OQ[i].p&&!OQ[i].salvo&&$('#oa'+i)?.value)await salvarOQ(i)}
function setModo(m){modo=m;R.correcao()}

/* ---------- Correção ---------- */
R.correcao=()=>{const p=prova(cur.prova)||S.provas[0];if(p)cur.prova=p.id;
 const sel=`<label>Prova<select onchange="cur.prova=this.value;R.correcao()">${S.provas.map(x=>`<option value="${x.id}"${p&&x.id===p.id?' selected':''}>${esc(x.id+' · '+x.titulo)}</option>`).join('')}</select></label>`;
 if(!S.provas.length){$('#correcao').innerHTML=`<h2>Correção</h2><div class=box><p>Você ainda não criou nenhuma prova.</p><button class=p onclick="Chat.open();Chat.montar()">Montar com o assistente</button></div>`;return}
 const man=`<div class=box><h3>Lançar respostas digitando</h3>${sel}<p>Digite a sequência de cada aluno (<b>ABCDE...</b>; <b>.</b> branco; <b>*</b> dupla marcação). ${gabCompleto(p)?'':'<span class=warn>Gabarito incompleto</span>'}</p>
 <div class=row><label>Ou importe um CSV (matricula,respostas)<input type=file accept=".csv" onchange="impResp(this.files[0])"></label></div>
 ${table(['Matrícula','Aluno','Respostas','Acertos','Nota',''],S.alunos.filter(a=>a.turma===p.turma).sort((a,b)=>a.nome.localeCompare(b.nome)).map(a=>{const c=S.correcoes.find(x=>x.id===p.id+'|'+a.id);
  return[a.matricula,a.nome,H(`<input id="r-${a.id}" style="width:min(380px,55vw);font-family:monospace;text-transform:uppercase" value="${c?c.respostas.map(r=>r||'.').join(''):''}" onchange="lancar('${a.id}')">`),H(`<span id="ac-${a.id}">${c?c.acertos+'/'+p.questoes:'-'}</span>`),H(`<b id="nt-${a.id}">${c?c.nota:'-'}</b>`),H(c?.fotos?`<button class=s onclick="verCartao('${c.id}')">${ic('img')}Ver cartão</button>`:'')]}))}</div>`;
 const topo=!modo?`<h2>Como você vai enviar os cartões?</h2><div class=esc>
  <button onclick="setModo('continuo')">${ic('camera')}<b>Fotos contínuas</b><span>Fotografa um cartão, o app lê na hora e já pede o próximo. Ideal para fazer com o celular na mão, aluno por aluno.</span></button>
  <button onclick="setModo('unico')">${ic('file')}<b>Envio único</b><span>Seleciona de uma vez várias fotos ou PDFs já salvos no aparelho (um lote inteiro).</span></button></div>`
  :`<h2>Correção ${modo==='continuo'?'· fotos contínuas':'· envio único'}</h2><div class=box><div class=row>${sel}
   ${modo==='continuo'?`<button class="p big" onclick="$('#cam').click()">${ic('camera')}Fotografar próximo cartão</button><label>ou escolher da galeria<input type=file accept="image/*" onchange="lerArquivos([...this.files]);this.value=''"></label>
   <input id=cam type=file accept="image/*" capture=environment hidden onchange="lerArquivos([...this.files]);this.value=''">`
   :`<label>Fotos (JPG, PNG, WEBP) ou PDF, quantos quiser<input type=file multiple accept="image/*,.pdf,application/pdf" onchange="lerArquivos([...this.files]);this.value=''"></label>`}
   <button class=s onclick="setModo(null)">Trocar modo</button></div>
   <p>Dica: enquadre a folha inteira, de cima, com os 4 quadrados pretos visíveis e boa luz. A foto fica guardada para você conferir depois em <i>Ver cartão</i>.</p><div id=omr-res></div></div>`;
 $('#correcao').innerHTML=topo+(modo?man:'');if(modo)renderOQ()};

/* ---------- Sobre ---------- */
R.sobre=()=>{$('#sobre').innerHTML=`<h2>Sobre o WebGabarito</h2>
 <div class=box><h3>${ic('info')} O que é</h3><p>O WebGabarito gera cartões-resposta com QR Code, cadastra gabaritos e corrige provas por foto ou PDF, com relatórios pedagógicos para a turma. Foi pensado para reduzir o tempo que o professor gasta corrigindo e deixar o processo simples.</p></div>
 <div class=box><h3>Autoria</h3><p>Desenvolvido por <b>Professor Esmael</b>.<br>Instagram: <a class=lk href="https://www.instagram.com/esmaelssz/" target="_blank" rel="noopener noreferrer">@esmaelssz</a></p>
 <p>© 2026 Professor Esmael. Todos os direitos reservados. O código, o layout, o cartão-resposta e os textos deste aplicativo não podem ser copiados, redistribuídos ou comercializados sem autorização do autor.</p></div>
 <div class=box><h3>Privacidade e seus dados</h3><p>O aplicativo funciona inteiramente no seu navegador. Nomes, matrículas, notas e fotos dos cartões ficam armazenados apenas neste aparelho e não são enviados a nenhum servidor nem a terceiros. Não há cadastro, cookies de rastreamento ou anúncios. O navegador guarda apenas preferências simples (tema, nome do professor e data do último backup).</p>
 <p>Como a turma é composta por alunos, trate esses dados com cuidado, conforme as regras da sua escola e a Lei Geral de Proteção de Dados (LGPD). Salve o backup no seu aparelho e use <i>Finalizar e limpar</i> quando terminar.</p></div>
 <div class=box><h3>Créditos de software livre</h3><p>Este aplicativo utiliza as bibliotecas qrcode-generator (MIT), jsQR (Apache-2.0), PDF.js (Apache-2.0) e Chart.js (MIT), cada uma sob a licença de seus respectivos autores.</p></div>
 <p>Todas as telas, relatórios impressos e cartões gerados trazem a identificação <b>Desenvolvido por Professor Esmael · @esmaelssz</b>. Para licenciar, adaptar ou usar em outra instituição, fale com o autor pelo Instagram.</p><p style="color:var(--mut)">Versão 2.0 · 2026</p>`};

/* ---------- marca d'água (tela e impressão de relatórios) ---------- */
const WMCSS='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;color:var(--ink);opacity:1';
function wm(){let d=document.getElementById('wm');if(!d){d=document.createElement('div');d.id='wm';d.setAttribute('aria-hidden','true');
 d.innerHTML='<svg width="100%" height="100%"><defs><pattern id="wmp" width="420" height="240" patternUnits="userSpaceOnUse" patternTransform="rotate(-25)"><g fill="currentColor" fill-opacity=".085" font-family="Arial,sans-serif" font-weight="700"><text x="10" y="70" font-size="17">Desenvolvido por Professor Esmael</text><text x="10" y="92" font-size="14">@esmaelssz · uso sem autorização proibido</text><text x="215" y="190" font-size="17">Desenvolvido por Professor Esmael</text><text x="215" y="212" font-size="14">@esmaelssz · uso sem autorização proibido</text></g></pattern></defs><rect width="100%" height="100%" fill="url(#wmp)"/></svg>';
 document.body.append(d)}d.style.cssText=WMCSS}
wm();new MutationObserver(wm).observe(document.body,{childList:true});setInterval(wm,3000);
