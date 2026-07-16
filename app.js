
const initialData = {
  empresa:{
    nome:"Agência Via Foco – Fotografia e Propaganda",
    responsavel:"Jovani Alves de Araújo",
    cpf:"906.879.651-87",
    telefone:"(62) 99850-8497",
    email:"agenciaviafoco@gmail.com",
    endereco:"Via de Acesso ao Bosque, Quadra 5, Lote 11, Jardim Flamboyant",
    instagram:"@via.foco",
    pix:"62 99850-8497",
    cidade:"Bela Vista de Goiás - GO",
    validade:10,
    condicoes:"Validade deste orçamento: 10 (dez) dias a partir da data de emissão."
  },
  clientes:[], servicos:[], produtos:[], fotografos:[], fornecedores:[], orcamentos:[], vendas:[]
};
let db = JSON.parse(localStorage.getItem("viaFocoDB")||"null") || initialData;
const save=()=>localStorage.setItem("viaFocoDB",JSON.stringify(db));
const money=v=>Number(v||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const esc=s=>String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#039;"}[m]));
const today=()=>new Date().toISOString().slice(0,10);
const nextId=list=>list.length?Math.max(...list.map(x=>x.id))+1:1;
const fmtDate=d=>d?new Date(d+"T12:00:00").toLocaleDateString("pt-BR"):"";
const content=document.querySelector("#content");

document.querySelectorAll("#menu button").forEach(b=>b.onclick=()=>navigate(b.dataset.page));
document.querySelector("#quick-quote").onclick=()=>openQuote();

function navigate(page){
  document.querySelectorAll("#menu button").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  const titles={dashboard:"Painel",orcamentos:"Orçamentos",vendas:"Vendas",clientes:"Clientes",servicos:"Serviços",produtos:"Produtos",fotografos:"Fotógrafos",fornecedores:"Fornecedores",empresa:"Dados da empresa",backup:"Backup"};
  document.querySelector("#page-title").textContent=titles[page];
  if(page==="dashboard") renderDashboard();
  else if(page==="orcamentos") renderQuotes();
  else if(page==="vendas") renderSales();
  else if(["clientes","servicos","produtos","fotografos","fornecedores"].includes(page)) renderRegistry(page);
  else if(page==="empresa") renderCompany();
  else if(page==="backup") renderBackup();
}
function renderDashboard(){
  const totalQuotes=db.orcamentos.reduce((a,b)=>a+Number(b.total||0),0);
  const totalSales=db.vendas.reduce((a,b)=>a+Number(b.total||0),0);
  const received=db.vendas.reduce((a,b)=>a+(b.pagamentos||[]).reduce((x,p)=>x+Number(p.valor||0),0),0);
  content.innerHTML=`
    <div class="grid cards">
      <div class="card"><div class="muted">Orçamentos</div><div class="metric">${db.orcamentos.length}</div><div class="small">${money(totalQuotes)} em propostas</div></div>
      <div class="card"><div class="muted">Vendas</div><div class="metric">${db.vendas.length}</div><div class="small">${money(totalSales)} vendidos</div></div>
      <div class="card"><div class="muted">Recebido</div><div class="metric">${money(received)}</div><div class="small">pagamentos registrados</div></div>
      <div class="card"><div class="muted">Clientes</div><div class="metric">${db.clientes.length}</div><div class="small">cadastrados</div></div>
    </div>
    <h2 class="section-title">Últimos orçamentos</h2>
    ${quoteTable(db.orcamentos.slice(-5).reverse())}`;
}
function quoteTable(list){
  if(!list.length)return `<div class="empty">Nenhum orçamento cadastrado.</div>`;
  return `<table><thead><tr><th>Nº</th><th>Cliente</th><th>Data</th><th>Total</th><th>Status</th><th>Ações</th></tr></thead><tbody>
  ${list.map(q=>`<tr><td>${q.numero}</td><td>${esc(clientName(q.clienteId))}</td><td>${fmtDate(q.data)}</td><td>${money(q.total)}</td><td><span class="badge ${q.status}">${esc(q.status)}</span></td>
  <td class="actions"><button class="secondary" onclick="viewQuote(${q.id})">Ver</button><button class="primary" onclick="openQuote(${q.id})">Editar</button>${q.status!=="convertido"?`<button class="success" onclick="convertToSale(${q.id})">Vender</button>`:""}</td></tr>`).join("")}
  </tbody></table>`;
}
function renderQuotes(){
  content.innerHTML=`<div class="toolbar"><button class="primary" onclick="openQuote()">+ Novo orçamento</button></div>${quoteTable(db.orcamentos.slice().reverse())}`;
}
function renderSales(){
  if(!db.vendas.length){content.innerHTML=`<div class="empty">Nenhuma venda registrada. Converta um orçamento aprovado em venda.</div>`;return}
  content.innerHTML=`<table><thead><tr><th>Venda</th><th>Cliente</th><th>Total</th><th>Recebido</th><th>Saldo</th><th>Ações</th></tr></thead><tbody>
  ${db.vendas.slice().reverse().map(v=>{const rec=(v.pagamentos||[]).reduce((a,p)=>a+Number(p.valor),0);return `<tr><td>${v.numero}</td><td>${esc(clientName(v.clienteId))}</td><td>${money(v.total)}</td><td>${money(rec)}</td><td>${money(v.total-rec)}</td><td class="actions"><button class="success" onclick="addPayment(${v.id})">Pagamento</button><button class="primary" onclick="viewSale(${v.id})">Ver/Recibos</button></td></tr>`}).join("")}
  </tbody></table>`;
}
function registryConfig(type){
  return {
    clientes:{sing:"Cliente",fields:[["nome","Nome / Razão social"],["documento","CPF / CNPJ"],["telefone","Telefone / WhatsApp"],["email","E-mail"],["endereco","Endereço"]]},
    servicos:{sing:"Serviço",fields:[["nome","Nome do serviço"],["descricao","Descrição"],["preco","Preço de venda","number"],["custo","Custo","number"]]},
    produtos:{sing:"Produto",fields:[["nome","Nome do produto"],["descricao","Descrição"],["preco","Preço de venda","number"],["custo","Custo","number"],["estoque","Estoque","number"]]},
    fotografos:{sing:"Fotógrafo",fields:[["nome","Nome"],["telefone","Telefone"],["especialidade","Especialidade"],["valorDiaria","Valor da diária","number"]]},
    fornecedores:{sing:"Fornecedor",fields:[["nome","Nome / Empresa"],["telefone","Telefone"],["email","E-mail"],["produtos","Produtos fornecidos"]]}
  }[type];
}
function renderRegistry(type){
  const cfg=registryConfig(type), list=db[type];
  content.innerHTML=`<div class="toolbar"><button class="primary" onclick="openRegistry('${type}')">+ Novo ${cfg.sing.toLowerCase()}</button></div>
  ${!list.length?`<div class="empty">Nenhum cadastro encontrado.</div>`:`<table><thead><tr>${cfg.fields.slice(0,3).map(f=>`<th>${f[1]}</th>`).join("")}<th>Ações</th></tr></thead><tbody>${list.map(x=>`<tr>${cfg.fields.slice(0,3).map(f=>`<td>${f[2]==="number"?money(x[f[0]]):esc(x[f[0]])}</td>`).join("")}<td class="actions"><button class="primary" onclick="openRegistry('${type}',${x.id})">Editar</button><button class="danger" onclick="removeRegistry('${type}',${x.id})">Excluir</button></td></tr>`).join("")}</tbody></table>`}`;
}
function openRegistry(type,id){
  const cfg=registryConfig(type), item=id?db[type].find(x=>x.id===id):{};
  openModal(`${id?"Editar":"Novo"} ${cfg.sing}`,`<form id="registry-form" class="form-grid">${cfg.fields.map(f=>`<label>${f[1]}<input name="${f[0]}" type="${f[2]||"text"}" step="0.01" value="${esc(item[f[0]]||"")}"></label>`).join("")}<div class="full actions"><button class="primary">Salvar</button></div></form>`);
  document.querySelector("#registry-form").onsubmit=e=>{e.preventDefault();const o=Object.fromEntries(new FormData(e.target));cfg.fields.filter(f=>f[2]==="number").forEach(f=>o[f[0]]=Number(o[f[0]]||0));if(id)Object.assign(item,o);else db[type].push({id:nextId(db[type]),...o});save();closeModal();renderRegistry(type)};
}
function removeRegistry(type,id){if(confirm("Deseja realmente excluir?")){db[type]=db[type].filter(x=>x.id!==id);save();renderRegistry(type)}}
function clientName(id){return db.clientes.find(x=>x.id===Number(id))?.nome||"Cliente não informado"}
function openQuote(id){
  const q=id?db.orcamentos.find(x=>x.id===id):{data:today(),validade:db.empresa.validade,status:"rascunho",itens:[],desconto:0,acrescimo:0,observacoes:""};
  openModal(id?"Editar orçamento":"Novo orçamento",`
  <form id="quote-form">
    <div class="form-grid">
      <label>Cliente<select name="clienteId" required><option value="">Selecione</option>${db.clientes.map(c=>`<option value="${c.id}" ${Number(q.clienteId)===c.id?"selected":""}>${esc(c.nome)}</option>`).join("")}</select></label>
      <label>Data<input name="data" type="date" value="${q.data||today()}" required></label>
      <label>Validade em dias<input name="validade" type="number" value="${q.validade||10}"></label>
      <label>Status<select name="status">${["rascunho","enviado","aprovado","recusado","cancelado"].map(s=>`<option ${q.status===s?"selected":""}>${s}</option>`).join("")}</select></label>
      <label class="full">Descrição do evento / trabalho<input name="evento" value="${esc(q.evento||"")}"></label>
    </div>
    <h3 class="section-title">Itens</h3>
    <div id="items"></div>
    <div class="toolbar no-print"><button type="button" class="secondary" onclick="addQuoteItem()">+ Adicionar item</button></div>
    <div class="form-grid">
      <label>Desconto (R$)<input name="desconto" type="number" step="0.01" value="${q.desconto||0}"></label>
      <label>Acréscimo (R$)<input name="acrescimo" type="number" step="0.01" value="${q.acrescimo||0}"></label>
      <label class="full">Observações<textarea name="observacoes">${esc(q.observacoes||"")}</textarea></label>
    </div>
    <div class="totals"><div class="total-line grand"><span>Total</span><span id="quote-total">R$ 0,00</span></div></div>
    <div class="actions" style="margin-top:18px"><button class="primary">Salvar orçamento</button></div>
  </form>`);
  window.currentItems=(q.itens||[]).map(x=>({...x}));
  renderQuoteItems();
  document.querySelector("#quote-form").onsubmit=e=>{
    e.preventDefault(); const o=Object.fromEntries(new FormData(e.target));
    o.clienteId=Number(o.clienteId);o.validade=Number(o.validade);o.desconto=Number(o.desconto||0);o.acrescimo=Number(o.acrescimo||0);o.itens=currentItems;o.total=calcTotal(o);
    if(id)Object.assign(q,o);else{const nid=nextId(db.orcamentos);db.orcamentos.push({id:nid,numero:String(nid).padStart(4,"0"),...o})}
    save();closeModal();renderQuotes();
  };
}
function addQuoteItem(){
  currentItems.push({tipo:"servico",descricao:"",quantidade:1,valor:0});renderQuoteItems();
}
function renderQuoteItems(){
  const el=document.querySelector("#items"); if(!el)return;
  el.innerHTML=currentItems.map((it,i)=>`<div class="item-row">
    <select onchange="setItemType(${i},this.value)"><option value="servico" ${it.tipo==="servico"?"selected":""}>Serviço</option><option value="produto" ${it.tipo==="produto"?"selected":""}>Produto</option><option value="manual" ${it.tipo==="manual"?"selected":""}>Manual</option></select>
    <select class="wide" onchange="chooseCatalogItem(${i},this.value)"><option value="">Selecionar item</option>${(it.tipo==="produto"?db.produtos:db.servicos).map(x=>`<option value="${x.id}">${esc(x.nome)}</option>`).join("")}</select>
    <input class="wide" placeholder="Descrição" value="${esc(it.descricao)}" onchange="currentItems[${i}].descricao=this.value">
    <div class="actions"><input style="width:80px" type="number" min="1" value="${it.quantidade}" onchange="currentItems[${i}].quantidade=Number(this.value);updateQuoteTotal()"><input style="width:120px" type="number" step="0.01" value="${it.valor}" onchange="currentItems[${i}].valor=Number(this.value);updateQuoteTotal()"><button type="button" class="danger" onclick="currentItems.splice(${i},1);renderQuoteItems()">×</button></div>
  </div>`).join("");
  updateQuoteTotal();
}
function setItemType(i,v){currentItems[i].tipo=v;renderQuoteItems()}
function chooseCatalogItem(i,id){const list=currentItems[i].tipo==="produto"?db.produtos:db.servicos;const x=list.find(a=>a.id===Number(id));if(x){currentItems[i].descricao=x.nome;currentItems[i].valor=Number(x.preco||0);renderQuoteItems()}}
function calcTotal(o){return Math.max(0,(o.itens||[]).reduce((a,b)=>a+Number(b.quantidade||0)*Number(b.valor||0),0)-Number(o.desconto||0)+Number(o.acrescimo||0))}
function updateQuoteTotal(){const f=document.querySelector("#quote-form");if(!f)return;const fd=new FormData(f);document.querySelector("#quote-total").textContent=money(calcTotal({itens:currentItems,desconto:fd.get("desconto"),acrescimo:fd.get("acrescimo")}))}
function viewQuote(id){
  const q=db.orcamentos.find(x=>x.id===id), c=db.clientes.find(x=>x.id===q.clienteId)||{};
  openModal(`Orçamento nº ${q.numero}`,documentHtml("ORÇAMENTO",q,c)+`<div class="actions no-print" style="margin-top:15px"><button class="primary" onclick="window.print()">Imprimir / Salvar PDF</button></div>`);
}
function documentHtml(title,q,c,extra=""){
  return `<div class="print-area">
  <div class="print-header"><img src="logo-via-foco.png"><div><h2>${title} Nº ${q.numero}</h2><strong>${esc(db.empresa.nome)}</strong><br>${esc(db.empresa.cidade)}<br>${esc(db.empresa.telefone)} · ${esc(db.empresa.email)}<br>${esc(db.empresa.instagram)}</div></div>
  <p><strong>Cliente:</strong> ${esc(c.nome||"")}<br><strong>CPF/CNPJ:</strong> ${esc(c.documento||"")}<br><strong>Telefone:</strong> ${esc(c.telefone||"")}<br><strong>Data:</strong> ${fmtDate(q.data)}</p>
  <p><strong>Trabalho:</strong> ${esc(q.evento||"")}</p>
  <table><thead><tr><th>Descrição</th><th>Qtd.</th><th>Valor unit.</th><th>Total</th></tr></thead><tbody>${q.itens.map(i=>`<tr><td>${esc(i.descricao)}</td><td>${i.quantidade}</td><td>${money(i.valor)}</td><td>${money(i.quantidade*i.valor)}</td></tr>`).join("")}</tbody></table>
  <div class="totals"><div class="total-line"><span>Desconto</span><span>${money(q.desconto)}</span></div><div class="total-line"><span>Acréscimos</span><span>${money(q.acrescimo)}</span></div><div class="total-line grand"><span>Total</span><span>${money(q.total)}</span></div></div>
  <p>${esc(q.observacoes||"")}</p><p><strong>${esc(db.empresa.condicoes)}</strong></p>${extra}</div>`;
}
function convertToSale(id){
  const q=db.orcamentos.find(x=>x.id===id); if(!q)return;
  if(!confirm("Transformar este orçamento em venda?"))return;
  const sid=nextId(db.vendas); db.vendas.push({id:sid,numero:String(sid).padStart(4,"0"),orcamentoId:q.id,clienteId:q.clienteId,data:today(),evento:q.evento,itens:q.itens,desconto:q.desconto,acrescimo:q.acrescimo,total:q.total,pagamentos:[]});
  q.status="convertido";save();renderQuotes();alert("Venda criada com sucesso.");
}
function addPayment(id){
  const v=db.vendas.find(x=>x.id===id);const rec=v.pagamentos.reduce((a,p)=>a+Number(p.valor),0);const saldo=v.total-rec;
  openModal(`Registrar pagamento · Venda ${v.numero}`,`<form id="pay-form" class="form-grid"><label>Data<input name="data" type="date" value="${today()}" required></label><label>Valor<input name="valor" type="number" step="0.01" max="${saldo}" required></label><label>Forma de pagamento<select name="forma"><option>Pix</option><option>Dinheiro</option><option>Cartão</option><option>Transferência</option><option>Boleto</option></select></label><label>Tipo<select name="tipo"><option>Entrada</option><option>Parcela</option><option>Quitação</option></select></label><label class="full">Observação<input name="observacao"></label><div class="full actions"><button class="success">Registrar e gerar recibo</button></div></form>`);
  document.querySelector("#pay-form").onsubmit=e=>{e.preventDefault();const p=Object.fromEntries(new FormData(e.target));p.id=nextId(v.pagamentos);p.valor=Number(p.valor);v.pagamentos.push(p);save();closeModal();viewReceipt(v.id,p.id)};
}
function viewSale(id){
  const v=db.vendas.find(x=>x.id===id);const c=db.clientes.find(x=>x.id===v.clienteId)||{};const rec=v.pagamentos.reduce((a,p)=>a+Number(p.valor),0);
  openModal(`Venda nº ${v.numero}`,documentHtml("VENDA",v,c,`<p><strong>Recebido:</strong> ${money(rec)}<br><strong>Saldo:</strong> ${money(v.total-rec)}</p>`)+`<h3 class="section-title no-print">Pagamentos e recibos</h3>${v.pagamentos.length?`<table class="no-print"><thead><tr><th>Data</th><th>Tipo</th><th>Forma</th><th>Valor</th><th></th></tr></thead><tbody>${v.pagamentos.map(p=>`<tr><td>${fmtDate(p.data)}</td><td>${esc(p.tipo)}</td><td>${esc(p.forma)}</td><td>${money(p.valor)}</td><td><button class="primary" onclick="viewReceipt(${v.id},${p.id})">Recibo</button></td></tr>`).join("")}</tbody></table>`:`<div class="empty no-print">Nenhum pagamento registrado.</div>`}`);
}
function viewReceipt(saleId,paymentId){
  const v=db.vendas.find(x=>x.id===saleId),p=v.pagamentos.find(x=>x.id===paymentId),c=db.clientes.find(x=>x.id===v.clienteId)||{};
  const totalPaid=v.pagamentos.reduce((a,x)=>a+Number(x.valor),0), saldo=v.total-totalPaid;
  openModal(`Recibo nº ${v.numero}-${String(p.id).padStart(2,"0")}`,`<div class="print-area">
    <div class="print-header"><img src="logo-via-foco.png"><div><h2>RECIBO Nº ${v.numero}-${String(p.id).padStart(2,"0")}</h2><strong>${esc(db.empresa.nome)}</strong><br>${esc(db.empresa.telefone)}<br>${esc(db.empresa.email)}</div></div>
    <p style="font-size:18px;line-height:1.7">Recebemos de <strong>${esc(c.nome||"")}</strong>, inscrito(a) no CPF/CNPJ nº <strong>${esc(c.documento||"")}</strong>, a importância de <strong>${money(p.valor)}</strong>, referente a pagamento do tipo <strong>${esc(p.tipo)}</strong> da Venda nº <strong>${v.numero}</strong>, originada do Orçamento nº <strong>${db.orcamentos.find(q=>q.id===v.orcamentoId)?.numero||""}</strong>.</p>
    <p><strong>Forma de pagamento:</strong> ${esc(p.forma)}<br><strong>Data do pagamento:</strong> ${fmtDate(p.data)}<br><strong>Saldo restante:</strong> ${money(saldo)}</p>
    <p>${esc(p.observacao||"")}</p><br><br><div style="text-align:center">_________________________________________<br>${esc(db.empresa.responsavel)}<br>${esc(db.empresa.nome)}</div>
  </div><div class="actions no-print" style="margin-top:15px"><button class="primary" onclick="window.print()">Imprimir / Salvar PDF</button></div>`);
}
function renderCompany(){
  const e=db.empresa;
  content.innerHTML=`<div class="card"><form id="company-form" class="form-grid">
  ${[["nome","Nome da empresa"],["responsavel","Responsável"],["cpf","CPF"],["telefone","Telefone/WhatsApp"],["email","E-mail"],["endereco","Endereço"],["instagram","Instagram"],["pix","Chave Pix"],["cidade","Cidade/UF"],["validade","Validade padrão (dias)","number"]].map(f=>`<label>${f[1]}<input name="${f[0]}" type="${f[2]||"text"}" value="${esc(e[f[0]])}"></label>`).join("")}
  <label class="full">Condições padrão<textarea name="condicoes">${esc(e.condicoes)}</textarea></label><div class="full"><button class="primary">Salvar dados</button></div></form></div>`;
  document.querySelector("#company-form").onsubmit=ev=>{ev.preventDefault();db.empresa={...db.empresa,...Object.fromEntries(new FormData(ev.target))};db.empresa.validade=Number(db.empresa.validade);save();alert("Dados salvos.")};
}
function renderBackup(){
  content.innerHTML=`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))"><div class="card"><h3>Exportar backup</h3><p class="muted">Baixe todos os cadastros, orçamentos, vendas e pagamentos.</p><button class="primary" onclick="exportBackup()">Baixar backup</button></div><div class="card"><h3>Restaurar backup</h3><p class="muted">Selecione um arquivo JSON gerado por este aplicativo.</p><input id="backup-file" type="file" accept=".json"><button class="secondary" style="margin-top:10px" onclick="importBackup()">Restaurar</button></div></div>`;
}
function exportBackup(){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:"application/json"}));a.download=`via-foco-backup-${today()}.json`;a.click();URL.revokeObjectURL(a.href)}
function importBackup(){const f=document.querySelector("#backup-file").files[0];if(!f)return alert("Selecione o arquivo.");const r=new FileReader();r.onload=()=>{try{db=JSON.parse(r.result);save();alert("Backup restaurado.");navigate("dashboard")}catch(e){alert("Arquivo inválido.")}};r.readAsText(f)}
function openModal(title,html){const t=document.querySelector("#modal-template").content.cloneNode(true);t.querySelector("h2").textContent=title;t.querySelector(".modal-body").innerHTML=html;t.querySelector(".close-modal").onclick=closeModal;t.querySelector(".modal-backdrop").onclick=e=>{if(e.target.classList.contains("modal-backdrop"))closeModal()};document.body.appendChild(t)}
function closeModal(){document.querySelector(".modal-backdrop")?.remove()}
if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
navigate("dashboard");
