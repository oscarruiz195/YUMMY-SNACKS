let CAT=['Todos','Dulces','Salados','Gomitas','Chocolates','Bebidas','Botanas'];
let catSel='Todos';
let dolar=parseFloat(localStorage.getItem('yummy_dolar')||'19.91');
let config=JSON.parse(localStorage.getItem('yummy_config')||'null')||{nombre:'YUMMY SNACKS',direccion:'',telefono:'',mensaje:'Gracias por endulzar tu día con Yummy Snacks. ¡Vuelve pronto! 💖'};
let productos=JSON.parse(localStorage.getItem('yummy_productos')||'null')||[
{id:1,nombre:'Gomitas Enchiladas',cat:'Gomitas',precio:55,stock:30,emoji:'🍬',img:''},
{id:2,nombre:'Papas Adobadas',cat:'Salados',precio:40,stock:25,emoji:'🥔',img:''},
{id:3,nombre:'Chocolate con Almendras',cat:'Chocolates',precio:65,stock:18,emoji:'🍫',img:''},
{id:4,nombre:'Paleta de Mango',cat:'Dulces',precio:35,stock:40,emoji:'🍭',img:''},
{id:5,nombre:'Refresco de Fresa',cat:'Bebidas',precio:30,stock:24,emoji:'🥤',img:''},
{id:6,nombre:'Cacahuates Japoneses',cat:'Botanas',precio:45,stock:22,emoji:'🥜',img:''},
];
let ticket=[];
let ventas=JSON.parse(localStorage.getItem('yummy_ventas')||'[]');
let cortes=JSON.parse(localStorage.getItem('yummy_cortes')||'[]');
let usuarios=JSON.parse(localStorage.getItem('yummy_usuarios')||'[]');
let acumulado=JSON.parse(localStorage.getItem('yummy_acum')||'{"total":0,"prendas":0}');
let desglose=JSON.parse(localStorage.getItem('yummy_desglose')||'null')||{efectivo:{total:0,count:0},tarjeta:{total:0,count:0},transferencia:{total:0,count:0},mixto:{total:0,count:0},mxn:{total:0,count:0},usd:{total:0,count:0,totalMXN:0},bancos:{},folios:[],porUsuario:{}};
let fotoTemp='';
let ultimaVenta=null;
let usuarioActual=localStorage.getItem('yummy_usuario_actual')||'admin';
let USA_API=true;

async function api(action,data){
  if(!USA_API) return null;
  try{
    let r=await fetch('api.php?action='+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data||{})});
    return await r.json();
  }catch(e){ USA_API=false; return null; }
}
async function cargarDesdeBD(){
  try{
    let r=await fetch('api.php?action=load'); let j=await r.json();
    if(j && j.config){
      config={nombre:j.config.nombre||'YUMMY SNACKS',direccion:j.config.direccion||'',telefono:j.config.telefono||'',mensaje:j.config.mensaje||config.mensaje};
      if(j.productos && j.productos.length){
        productos=j.productos.map(p=>({id:Number(p.id),nombre:p.nombre,cat:p.categoria,precio:Number(p.precio),stock:Number(p.stock),img:p.img||'',emoji:'🍬'}));
      }
      if(j.usuarios) usuarios=j.usuarios;
      if(j.ventas) ventas=j.ventas.map(v=>({fecha:v.fecha,total:Number(v.total),moneda:v.moneda,paga:Number(v.paga),metodo:v.metodo,terminal:v.terminal||'',folio:v.folio||'',cambio:Number(v.cambio),prendas:Number(v.prendas),cel:v.cel||'',atendidoPor:v.atendido_por||'admin',items:[]}));
      if(j.cortes) cortes=j.cortes.map(c=>({fecha:c.fecha,esperado:Number(c.esperado),contado:Number(c.contado),diferencia:Number(c.diferencia),nota:c.nota||'',cortadoPor:c.cortado_por||'',desglose:JSON.parse(c.desglose||'{}')}));
      aplicarConfig(); renderProductos(); renderReportes();
    }
  }catch(e){}
}
function save(){localStorage.setItem('yummy_config',JSON.stringify(config));localStorage.setItem('yummy_productos',JSON.stringify(productos));localStorage.setItem('yummy_ventas',JSON.stringify(ventas));localStorage.setItem('yummy_cortes',JSON.stringify(cortes));localStorage.setItem('yummy_usuarios',JSON.stringify(usuarios));localStorage.setItem('yummy_acum',JSON.stringify(acumulado));localStorage.setItem('yummy_desglose',JSON.stringify(desglose));localStorage.setItem('yummy_dolar',String(dolar));localStorage.setItem('yummy_usuario_actual',usuarioActual);}
function fmt(n){return '$'+Number(n||0).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2})}
function actualizarAtendiendo(){document.getElementById('atendiendoTop').innerText='Atendiendo: '+usuarioActual;document.getElementById('atendiendoTicket').innerText=usuarioActual;}
function entrar(){let u=(document.getElementById('loginUser').value||'').trim();let p=document.getElementById('loginPass').value||'';let uLow=u.toLowerCase();if((uLow==='admin'&&p==='admin')||usuarios.some(x=>x.nombre.toLowerCase()===uLow&&x.pass===p)){usuarioActual=u||'admin';save();actualizarAtendiendo();document.getElementById('login').style.display='none';document.getElementById('loginMsg').innerText='';}else{document.getElementById('loginMsg').innerText='Usuario o contraseña incorrecta';}}
function salir(){if(!confirm('¿Cerrar sesión?'))return;ticket=[];document.getElementById('paga').value='';document.getElementById('folioTarjeta').value='';document.getElementById('folioTransferencia').value='';document.getElementById('celCliente').value='';document.getElementById('loginUser').value='';document.getElementById('loginPass').value='';document.getElementById('login').style.display='flex';window.scrollTo(0,0);}
function detectarUbicacion(){document.getElementById('msgUbicacion').innerText='Detectando tu ubicación... permite el acceso.';if(!navigator.geolocation){document.getElementById('msgUbicacion').innerText='No se pudo detectar la ubicación.';return;}navigator.geolocation.getCurrentPosition(async function(pos){let lat=pos.coords.latitude,lon=pos.coords.longitude;try{let r=await fetch('https://nominatim.openstreetmap.org/reverse?format=json&lat='+lat+'&lon='+lon);let j=await r.json();let dir=j.display_name||'';document.getElementById('cfgDireccion').value=dir;config.direccion=dir;save();aplicarConfig();document.getElementById('msgUbicacion').innerText='Ubicación detectada y guardada.';}catch(e){let dir='Lat: '+lat.toFixed(5)+', Lon: '+lon.toFixed(5);document.getElementById('cfgDireccion').value=dir;config.direccion=dir;save();aplicarConfig();document.getElementById('msgUbicacion').innerText='Ubicación detectada por coordenadas.';}},function(){document.getElementById('msgUbicacion').innerText='No se pudo detectar. Permite la ubicación y vuelve a intentar.';});}
function aplicarConfig(){document.getElementById('nombreTop').innerText=config.nombre;document.getElementById('direccionTop').innerText=config.direccion?config.direccion+' • '+config.telefono:config.telefono;document.getElementById('loginDireccion').innerText=config.direccion||'';document.getElementById('cfgNombre').value=config.nombre;document.getElementById('cfgDireccion').value=config.direccion;document.getElementById('cfgTelefono').value=config.telefono;document.getElementById('cfgMensaje').value=config.mensaje;renderPreviewTicket();}
function guardarConfig(){config={nombre:document.getElementById('cfgNombre').value||'YUMMY SNACKS',direccion:document.getElementById('cfgDireccion').value||'',telefono:document.getElementById('cfgTelefono').value||'',mensaje:document.getElementById('cfgMensaje').value||'Gracias por endulzar tu día con Yummy Snacks. ¡Vuelve pronto! 💖'};save();api('save_config',config);aplicarConfig();document.getElementById('msgConfig').innerText='Configuración guardada.';}
function renderPreviewTicket(){let v={fecha:new Date().toLocaleString('es-MX'),total:140,items:[{cant:2,nombre:'Gomitas Enchiladas',precio:55},{cant:1,nombre:'Refresco de Fresa',precio:30}],paga:200,moneda:'MXN',cambio:60,metodo:'Efectivo',terminal:'',folio:'',cel:'',atendidoPor:usuarioActual};document.getElementById('previewTicket').innerHTML=generarTicketInner(v);}
function generarTicketInner(venta){return '<div style="font-family:Arial,sans-serif;text-align:center;max-width:300px;margin:0 auto;color:#111">'
+'<div style="background:#ff2e7a;color:#fff;padding:12px;border-radius:14px 14px 0 0"><img src="logo.png" style="height:70px;max-width:260px;object-fit:contain;background:#fff;border-radius:12px;padding:4px" onerror="this.style.display=\'none\'"><div style="font-weight:900;font-size:20px;margin-top:6px">'+config.nombre+'</div><div style="font-size:11px;opacity:.9">'+config.direccion+'</div><div style="font-size:11px;opacity:.9">'+config.telefono+'</div></div>'
+'<div style="border:1px solid #ffd1e0;border-top:none;border-radius:0 0 14px 14px;padding:12px">'
+'<div style="font-size:11px;color:#888">'+venta.fecha+' • Atendido por: <b style="color:#ff2e7a">'+(venta.atendidoPor||usuarioActual)+'</b></div>'
+'<div style="text-align:left;font-size:13px;line-height:1.7;margin:10px 0">'+venta.items.map(i=>'<div style="display:flex;justify-content:space-between"><span>'+i.cant+' x '+i.nombre+'</span><b>'+fmt(i.precio*i.cant)+'</b></div>').join('')+'</div>'
+'<div style="border-top:1px dashed #ffb3cd;padding-top:8px;display:flex;justify-content:space-between;font-size:18px;font-weight:900"><span>TOTAL</span><span>'+fmt(venta.total)+'</span></div>'
+'<div style="font-size:12px;color:#555;margin-top:6px">Paga: '+fmt(venta.paga)+' '+venta.moneda+' • Cambio: '+fmt(venta.cambio)+'<br>Método: '+venta.metodo+' '+(venta.terminal?'- '+venta.terminal:'')+' '+(venta.folio?'<br>Folio: '+venta.folio:'')+'<br>Atendido por: <b>'+(venta.atendidoPor||usuarioActual)+'</b></div>'
+'<div style="background:#fff5f8;border-radius:10px;padding:10px;margin-top:10px;font-size:13px;line-height:1.5">💖 <b>¡Muchas gracias por tu compra!</b><br>'+config.mensaje+'<br><span style="font-size:11px;color:#ff2e7a">Te atendió '+(venta.atendidoPor||usuarioActual)+' • Te esperamos pronto en '+config.nombre+'</span></div>'
+'</div></div>';}
function verTicketPrueba(){let v={fecha:new Date().toLocaleString('es-MX'),total:140,items:[{cant:2,nombre:'Gomitas Enchiladas',precio:55},{cant:1,nombre:'Refresco de Fresa',precio:30}],paga:200,moneda:'MXN',cambio:60,metodo:'Efectivo',terminal:'',folio:'',cel:'',atendidoPor:usuarioActual};let w=window.open('','','width=400,height=650');w.document.write('<html><body style="background:#fff5f8;padding:16px">'+generarTicketInner(v)+'<div style="text-align:center;margin-top:12px"><button onclick="window.print()" style="padding:10px 18px;border-radius:10px;background:#ff2e7a;color:#fff;border:none;font-weight:bold">Imprimir</button></div></body></html>');}
function previewFoto(input){let f=input.files[0];if(!f)return;let r=new FileReader();r.onload=function(e){fotoTemp=e.target.result;let img=document.getElementById('previewImg');img.src=fotoTemp;img.style.display='block';};r.readAsDataURL(f);}
function ver(id,btn){document.querySelectorAll('.menu button').forEach(b=>b.classList.remove('act'));if(btn)btn.classList.add('act');['ventas','corte','inventario','reportes','config','usuarios'].forEach(v=>document.getElementById('v-'+v).classList.add('hidden'));document.getElementById('v-'+id).classList.remove('hidden');if(id==='corte')renderCorte();if(id==='inventario')renderInv();if(id==='reportes')renderReportes();if(id==='usuarios')renderUsu();if(id==='config')aplicarConfig();}
function renderCats(){document.getElementById('cats').innerHTML=CAT.map(c=>'<button class="'+(c===catSel?'act':'')+'" onclick="catSel=\''+c+'\';renderCats();renderProductos()">'+c+'</button>').join('')}
function renderProductos(){let q=(document.getElementById('buscador').value||'').toLowerCase();let lista=productos.filter(p=>(catSel==='Todos'||p.cat===catSel)&&(!q||p.nombre.toLowerCase().includes(q)));document.getElementById('productos').innerHTML=lista.map(p=>'<div class="prod" onclick="addTicket('+p.id+')">'+(p.img?'<img src="'+p.img+'">':'<div class="emoji">'+(p.emoji||'🍬')+'</div>')+'<b>'+p.nombre+'</b><small>'+p.cat+' • Stock: '+p.stock+'</small><div class="p">'+fmt(p.precio)+'</div><span class="badge">'+(p.stock<=0?'AGOTADO':'Disponible')+'</span></div>').join('');}
function addTicket(id){let p=productos.find(x=>x.id===id);if(!p)return;if(p.stock<=0){alert('Este snack está agotado');return}let t=ticket.find(x=>x.id===id);if(t){if(t.cant>=p.stock){alert('Ya no hay más stock de '+p.nombre);return}t.cant++}else ticket.push({id,cant:1});renderTicket();calcular();}
function renderTicket(){if(ticket.length===0){document.getElementById('ticket').innerHTML='';return}document.getElementById('ticket').innerHTML=ticket.map(t=>{let p=productos.find(x=>x.id===t.id);return '<tr><td>'+(p.img?'<img src="'+p.img+'" style="width:40px;height:40px;object-fit:cover;border-radius:8px;vertical-align:middle"> ':'')+'<b>'+p.nombre+'</b><br><small>'+p.cat+'</small></td><td>'+fmt(p.precio)+'</td><td><div class="qty"><button onclick="cambiarCant('+t.id+',-1)">-</button><b>'+t.cant+'</b><button onclick="cambiarCant('+t.id+',1)">+</button></div></td><td><b>'+fmt(p.precio*t.cant)+'</b></td><td><button onclick="quitar('+t.id+')" style="background:#ffe4ef;border:none;padding:6px 10px;border-radius:8px;cursor:pointer">✕</button></td></tr>'}).join('');}
function cambiarCant(id,d){let t=ticket.find(x=>x.id===id);let p=productos.find(x=>x.id===id);if(!t)return;t.cant+=d;if(t.cant<=0)ticket=ticket.filter(x=>x.id!==id);if(t.cant>p.stock)t.cant=p.stock;renderTicket();calcular();}
function quitar(id){ticket=ticket.filter(x=>x.id!==id);renderTicket();calcular();}
function totalMXN(){return ticket.reduce((a,t)=>{let p=productos.find(x=>x.id===t.id);return a+p.precio*t.cant},0)}
function calcular(){let total=totalMXN();let moneda=document.getElementById('moneda').value;let paga=parseFloat(document.getElementById('paga').value)||0;let pagaMXN=moneda==='USD'?paga*dolar:paga;document.getElementById('totalTxt').innerText=fmt(total)+' MXN';document.getElementById('totalUsdTxt').innerText='Total en dólares: $'+(total/dolar).toFixed(2)+' USD • Tipo de cambio $'+dolar.toFixed(2);let cambio=pagaMXN-total;let cambioTxt=fmt(Math.max(0,cambio));if(moneda==='USD'&&paga>0) cambioTxt+=' MXN • $'+(Math.max(0,cambio)/dolar).toFixed(2)+' USD';if(paga===0) cambioTxt='$0.00';document.getElementById('cambioTxt').innerText=cambioTxt;document.getElementById('acumTxt').innerText=fmt(acumulado.total)+' • '+acumulado.prendas+' snacks';let terminal=document.getElementById('terminal').value;document.getElementById('textoCobrarTerminal').innerText='COBRAR '+fmt(total)+' EN TERMINAL '+terminal.toUpperCase();}
function toggleTerminal(){let m=document.getElementById('metodo').value;document.getElementById('terminal').disabled=(m!=='Tarjeta');document.getElementById('cajaTarjeta').classList.toggle('hidden', m!=='Tarjeta');document.getElementById('cajaTransferencia').classList.toggle('hidden', m!=='Transferencia');calcular();}
function limpiarTicket(){ticket=[];document.getElementById('paga').value='';document.getElementById('folioTarjeta').value='';document.getElementById('folioTransferencia').value='';document.getElementById('celCliente').value='';document.getElementById('btnWsp').classList.add('hidden');ultimaVenta=null;renderTicket();calcular();}
function actualizarDolar(){let v=parseFloat(document.getElementById('dolarInput').value);if(!v||v<=0){alert('Tipo de cambio no válido');return}dolar=v;document.getElementById('dolarTxt').innerText=dolar.toFixed(2);save();calcular();}
function wrapText(ctx, text, x, y, maxWidth, lineHeight){let words=text.split(' ');let line='';let yy=y;for(let n=0;n<words.length;n++){let test=line+words[n]+' ';if(ctx.measureText(test).width>maxWidth&&n>0){ctx.fillText(line,x,yy);line=words[n]+' ';yy+=lineHeight;}else{line=test;}}ctx.fillText(line,x,yy);return yy+lineHeight;}
async function generarImagenTicket(venta){
  let canvas=document.getElementById('canvasTicket');
  let ctx=canvas.getContext('2d');
  let h=620+venta.items.length*32;
  canvas.width=600;canvas.height=h;
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,600,h);
  ctx.fillStyle='#ff2e7a';ctx.fillRect(0,0,600,170);
  ctx.fillStyle='#ffffff';ctx.font='900 34px Arial';ctx.textAlign='center';
  try{
    let img=new Image();img.src='logo.png';
    await new Promise(res=>{img.onload=res;img.onerror=res;setTimeout(res,800);});
    if(img.naturalWidth>0){ctx.fillStyle='#ffffff';ctx.fillRect(200,12,200,70);ctx.drawImage(img,210,16,180,62);}
  }catch(e){}
  ctx.fillText(config.nombre,300,112);
  ctx.font='12px Arial';ctx.fillStyle='#ffffff';
  let yDir=132; yDir=wrapText(ctx, config.direccion||'', 300, yDir, 540, 16);
  ctx.fillText(config.telefono||'',300,yDir+4);
  ctx.fillStyle='#111111';ctx.textAlign='left';ctx.font='12px Arial';
  ctx.fillText(venta.fecha+'  •  Atendido por: '+venta.atendidoPor,20,200);
  ctx.fillStyle='#ff2e7a';ctx.fillRect(20,212,560,2);
  let y=250;
  ctx.fillStyle='#111111';ctx.font='14px Arial';
  venta.items.forEach(i=>{
    ctx.fillText(i.cant+' x '+i.nombre,20,y);
    ctx.textAlign='right';ctx.fillText(fmt(i.precio*i.cant),580,y);ctx.textAlign='left';y+=32;
  });
  ctx.fillStyle='#ff2e7a';ctx.fillRect(20,y,560,2);y+=38;
  ctx.font='900 26px Arial';ctx.fillText('TOTAL',20,y);ctx.textAlign='right';ctx.fillText(fmt(venta.total),580,y);ctx.textAlign='left';y+=34;
  ctx.font='13px Arial';ctx.fillStyle='#555555';
  ctx.fillText('Paga: '+fmt(venta.paga)+' '+venta.moneda+'  •  Cambio: '+fmt(venta.cambio),20,y);y+=24;
  ctx.fillText('Método: '+venta.metodo+(venta.terminal?' - '+venta.terminal:''),20,y);y+=24;
  if(venta.folio){ctx.fillText('Folio: '+venta.folio,20,y);y+=24;}
  ctx.fillText('Atendido por: '+venta.atendidoPor,20,y);y+=38;
  ctx.fillStyle='#fff5f8';ctx.fillRect(20,y,560,86);
  ctx.fillStyle='#ff2e7a';ctx.font='900 16px Arial';ctx.textAlign='center';
  ctx.fillText('¡Muchas gracias por tu compra!',300,y+28);
  ctx.fillStyle='#333333';ctx.font='13px Arial';
  y=wrapText(ctx, config.mensaje, 300, y+50, 500, 18);
  ctx.fillStyle='#ff2e7a';ctx.font='12px Arial';
  ctx.fillText('Te atendió '+venta.atendidoPor+' • Te esperamos pronto',300,y+14);
  return new Promise(res=>{canvas.toBlob(b=>res(b),'image/png');});
}
async function enviarImagenWsp(){
  if(!ultimaVenta){alert('Primero cobra una venta');return;}
  let cel=(document.getElementById('celCliente').value||ultimaVenta.cel||'').replace(/\D/g,'');
  if(cel.length===10) cel='52'+cel;
  if(!cel||cel.length<12){let nuevo=prompt('Celular del cliente (10 dígitos)');if(!nuevo)return;cel=nuevo.replace(/\D/g,'');if(cel.length===10)cel='52'+cel;document.getElementById('celCliente').value=cel;}
  document.getElementById('msgVenta').innerText='Generando imagen del ticket...';
  let blob=await generarImagenTicket(ultimaVenta);
  let file=new File([blob],'ticket-yummy-snacks.png',{type:'image/png'});
  if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
    try{ await navigator.share({files:[file],title:'Ticket '+config.nombre,text:'Ticket '+config.nombre+' • Total '+fmt(ultimaVenta.total)}); document.getElementById('msgVenta').innerText='Imagen lista para enviar por WhatsApp'; return; }catch(e){}
  }
  let url=URL.createObjectURL(blob);
  let a=document.createElement('a');a.href=url;a.download='ticket-yummy-snacks.png';a.click();
  document.getElementById('msgVenta').innerText='Imagen del ticket descargada. En WhatsApp, adjunta esa imagen al cliente '+cel;
  window.open('https://wa.me/'+cel,'_blank');
}
function cobrar(){
  let total=totalMXN();if(total<=0){alert('Agrega al menos 1 snack');return}
  let moneda=document.getElementById('moneda').value;let paga=parseFloat(document.getElementById('paga').value)||0;let metodo=document.getElementById('metodo').value;let terminal=document.getElementById('terminal').value;
  let pagaMXN=moneda==='USD'?paga*dolar:paga;
  let folio='';
  if(metodo==='Tarjeta'){folio=(document.getElementById('folioTarjeta').value||'').trim();if(!folio){alert('Primero cobra '+fmt(total)+' en tu terminal '+terminal+' y escribe el folio. Sin folio no se puede cobrar con tarjeta.');return;}if(pagaMXN>0&&pagaMXN<total){alert('Tarjeta: el monto debe cubrir el total');return;}pagaMXN=total;}
  if(metodo==='Transferencia'){folio=(document.getElementById('folioTransferencia').value||'').trim();if(!folio){alert('Escribe el folio / referencia de la transferencia.');return;}pagaMXN=total;}
  if(metodo==='Efectivo'&&pagaMXN<total){alert('Con '+fmt(pagaMXN)+' no alcanza. Total: '+fmt(total));return;}
  if(metodo==='Mixto'&&pagaMXN<total){alert('Con '+fmt(pagaMXN)+' no alcanza. Total: '+fmt(total));return;}
  for(let t of ticket){let p=productos.find(x=>x.id===t.id);p.stock-=t.cant;}
  let prendas=ticket.reduce((a,t)=>a+t.cant,0);let cambio=Math.max(0,pagaMXN-total);
  let cel=document.getElementById('celCliente').value||'';
  let venta={fecha:new Date().toLocaleString('es-MX'),total,moneda,paga:pagaMXN,metodo,terminal:metodo==='Efectivo'?'':terminal,folio:folio,cambio,prendas,cel:cel,atendidoPor:usuarioActual,items:ticket.map(t=>{let p=productos.find(x=>x.id===t.id);return {nombre:p.nombre,precio:p.precio,cant:t.cant}})};
  ventas.unshift(venta);acumulado.total+=total;acumulado.prendas+=prendas;
  let key=metodo.toLowerCase();if(!desglose[key])desglose[key]={total:0,count:0};desglose[key].total+=total;desglose[key].count+=1;
  let mk=moneda.toLowerCase();if(!desglose[mk])desglose[mk]={total:0,count:0,totalMXN:0};if(moneda==='USD'){desglose.usd.total+=paga;desglose.usd.totalMXN+=total;desglose.usd.count+=1;}else{desglose.mxn.total+=total;desglose.mxn.count+=1;}
  if(!desglose.porUsuario)desglose.porUsuario={};if(!desglose.porUsuario[usuarioActual])desglose.porUsuario[usuarioActual]={total:0,count:0};desglose.porUsuario[usuarioActual].total+=total;desglose.porUsuario[usuarioActual].count+=1;
  if(metodo==='Tarjeta'||metodo==='Transferencia'){let b=terminal||'Otra';if(!desglose.bancos[b])desglose.bancos[b]={total:0,count:0};desglose.bancos[b].total+=total;desglose.bancos[b].count+=1;desglose.folios.unshift({fecha:venta.fecha,metodo,terminal,folio,total,atendidoPor:usuarioActual});}
  save(); api('cobrar',{venta:venta});
  ultimaVenta=venta;
  document.getElementById('msgVenta').innerText='Venta cobrada - '+fmt(total)+' - Cambio: '+fmt(cambio)+(folio?' - Folio: '+folio:'')+' - Atendido por: '+usuarioActual;
  document.getElementById('btnWsp').classList.remove('hidden');
  if(cel){ enviarImagenWsp(); }
  else if(confirm('Venta cobrada '+fmt(total)+' - Cambio '+fmt(cambio)+'\n\n¿Imprimir ticket?')){let w=window.open('','','width=400,height=650');w.document.write('<html><body style="background:#fff5f8;padding:16px">'+generarTicketInner(venta)+'<div style="text-align:center;margin-top:12px"><button onclick="window.print()" style="padding:10px 18px;border-radius:10px;background:#ff2e7a;color:#fff;border:none;font-weight:bold">Imprimir</button></div></body></html>');}
  ticket=[];document.getElementById('paga').value='';document.getElementById('folioTarjeta').value='';document.getElementById('folioTransferencia').value='';renderTicket();renderProductos();calcular();
}
function renderCorte(){
  let total=acumulado.total;
  let ventasCount=desglose.efectivo.count+desglose.tarjeta.count+desglose.transferencia.count+desglose.mixto.count;
  document.getElementById('corteInfo').innerHTML='<div style="display:flex;justify-content:space-between;font-size:20px;font-weight:900"><span>TOTAL SIN CORTAR</span><span>'+fmt(total)+'</span></div><div style="display:flex;justify-content:space-between;color:#666;margin-top:6px"><span>Snacks</span><span>'+acumulado.prendas+'</span></div><div style="display:flex;justify-content:space-between;color:#666"><span>Ventas en este corte</span><span>'+ventasCount+'</span></div><div style="display:flex;justify-content:space-between;color:#ff2e7a;font-weight:900;margin-top:6px"><span>Atendiendo ahora</span><span>'+usuarioActual+'</span></div>';
  document.getElementById('corteMetodos').innerHTML=
    '<div class="corteBox"><span>💵 EFECTIVO</span><b>'+fmt(desglose.efectivo.total)+'</b><span>'+desglose.efectivo.count+' ventas</span></div>'
    +'<div class="corteBox"><span>💳 TARJETA</span><b>'+fmt(desglose.tarjeta.total)+'</b><span>'+desglose.tarjeta.count+' ventas</span></div>'
    +'<div class="corteBox"><span>🏦 TRANSFERENCIA</span><b>'+fmt(desglose.transferencia.total)+'</b><span>'+desglose.transferencia.count+' ventas</span></div>'
    +'<div class="corteBox"><span>🔀 MIXTO</span><b>'+fmt(desglose.mixto.total)+'</b><span>'+desglose.mixto.count+' ventas</span></div>'
    +'<div class="corteBox" style="background:#fff5f8"><span>TOTAL</span><b>'+fmt(total)+'</b><span>'+ventasCount+' ventas</span></div>';
  document.getElementById('corteMoneda').innerHTML=
    '<div class="corteBox"><span>PESOS MXN</span><b>'+fmt(desglose.mxn.total)+'</b><span>'+desglose.mxn.count+' ventas</span></div>'
    +'<div class="corteBox"><span>DÓLARES USD</span><b>$'+desglose.usd.total.toFixed(2)+' USD</b><span>'+desglose.usd.count+' ventas • '+fmt(desglose.usd.totalMXN)+' MXN</span></div>'
    +'<div class="corteBox"><span>TIPO DE CAMBIO</span><b>$'+dolar.toFixed(2)+'</b><span>Al momento del corte</span></div>';
  let bancosHtml='<div class="corteDetalle"><b>Por Banco / Terminal</b>';
  for(let b in desglose.bancos){bancosHtml+='<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eee"><span>'+b+' • '+desglose.bancos[b].count+' ventas</span><b>'+fmt(desglose.bancos[b].total)+'</b></div>';}
  bancosHtml+='</div>';
  document.getElementById('corteBancos').innerHTML=bancosHtml;
  let foliosHtml='<div class="corteDetalle"><b>Folios para Conciliar</b>';
  if(desglose.folios.length===0) foliosHtml+='<p style="color:#999;padding:8px 0"></p>';
  else foliosHtml+=desglose.folios.map(f=>'<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eee"><span>'+f.fecha+' • '+f.metodo+' - '+f.terminal+' • Folio: <b>'+f.folio+'</b> • '+f.atendidoPor+'</span><b>'+fmt(f.total)+'</b></div>').join('');
  foliosHtml+='</div>';
  document.getElementById('corteFolios').innerHTML=foliosHtml;
  let usuHtml='<div class="corteDetalle"><b>Por Quién Atendió</b>';
  if(!desglose.porUsuario||Object.keys(desglose.porUsuario).length===0) usuHtml+='<p style="color:#999;padding:8px 0"></p>';
  else for(let u in desglose.porUsuario){usuHtml+='<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eee"><span>👤 '+u+' • '+desglose.porUsuario[u].count+' ventas</span><b>'+fmt(desglose.porUsuario[u].total)+'</b></div>';}
  usuHtml+='</div>';
  document.getElementById('corteUsuarios').innerHTML=usuHtml;
  document.getElementById('histCortes').innerHTML=cortes.length?cortes.map((c,idx)=>'<div style="padding:10px;border-bottom:1px solid #eee"><b>'+c.fecha+'</b> - Esperado: '+fmt(c.esperado)+' - Contado: '+fmt(c.contado)+' - Diferencia: '+fmt(c.diferencia)+' - '+c.nota+' - Corte hecho por: '+(c.cortadoPor||'')+'<br><small>Efectivo: '+fmt(c.desglose?c.desglose.efectivo.total:0)+' • Tarjeta: '+fmt(c.desglose?c.desglose.tarjeta.total:0)+' • Transferencia: '+fmt(c.desglose?c.desglose.transferencia.total:0)+' • USD: $'+(c.desglose?c.desglose.usd.total.toFixed(2):'0.00')+'</small><br><button onclick="imprimirCorteHistorial('+idx+')" style="margin-top:6px;background:#29b6f6;color:#fff;border:none;padding:6px 12px;border-radius:8px;cursor:pointer;font-weight:bold">Imprimir Este Corte</button></div>').join(''):'';
}
function hacerCorte(){
  let contado=parseFloat(document.getElementById('cajaContado').value)||0;let nota=document.getElementById('cajaNota').value||'';let esperado=acumulado.total;let dif=contado-esperado;
  if(!confirm('¿Hacer corte? Esperado '+fmt(esperado)+' - Contado '+fmt(contado)+' - Diferencia '+fmt(dif)+' - Corte hecho por: '+usuarioActual))return;
  let corteGuardado={fecha:new Date().toLocaleString('es-MX'),esperado,contado,diferencia:dif,nota,cortadoPor:usuarioActual,desglose:JSON.parse(JSON.stringify(desglose))};
  cortes.unshift(corteGuardado);
  acumulado={total:0,prendas:0};desglose={efectivo:{total:0,count:0},tarjeta:{total:0,count:0},transferencia:{total:0,count:0},mixto:{total:0,count:0},mxn:{total:0,count:0},usd:{total:0,count:0,totalMXN:0},bancos:{},folios:[],porUsuario:{}};
  save(); api('corte',{esperado,contado,diferencia:dif,nota,cortadoPor:usuarioActual,desglose:corteGuardado.desglose});
  renderCorte();calcular();
  document.getElementById('msgCorte').innerText='Corte hecho por '+usuarioActual+'. Acumulado en $0. Diferencia: '+fmt(dif);
  if(confirm('Corte hecho. ¿Imprimir este corte que acabas de hacer?')){imprimirCorteHistorial(0);}
}
function generarHtmlCorte(c){
  let d=c.desglose||{efectivo:{total:0,count:0},tarjeta:{total:0,count:0},transferencia:{total:0,count:0},mixto:{total:0,count:0},mxn:{total:0,count:0},usd:{total:0,count:0,totalMXN:0},bancos:{},folios:[],porUsuario:{}};
  let totalVentas=(d.efectivo.count||0)+(d.tarjeta.count||0)+(d.transferencia.count||0)+(d.mixto.count||0);
  let html='<html><head><title>Corte '+config.nombre+'</title></head><body style="font-family:Arial,sans-serif;max-width:380px;margin:0 auto;padding:16px">'
  +'<div style="text-align:center"><img src="logo.png" style="height:60px" onerror="this.style.display=\'none\'"><div style="font-weight:900;font-size:20px;color:#ff2e7a">'+config.nombre+'</div><div style="font-size:12px">'+config.direccion+'<br>'+config.telefono+'</div><div style="font-size:12px;color:#888">'+c.fecha+' • Corte hecho por: '+c.cortadoPor+'</div></div><hr>'
  +'<h3 style="text-align:center">CORTE DE CAJA</h3>'
  +'<div style="display:flex;justify-content:space-between;font-size:18px;font-weight:900"><span>Total Vendido</span><span>'+fmt(c.esperado)+'</span></div>'
  +'<div style="display:flex;justify-content:space-between"><span>Efectivo</span><span>'+fmt(d.efectivo.total)+' ('+d.efectivo.count+')</span></div>'
  +'<div style="display:flex;justify-content:space-between"><span>Tarjeta</span><span>'+fmt(d.tarjeta.total)+' ('+d.tarjeta.count+')</span></div>'
  +'<div style="display:flex;justify-content:space-between"><span>Transferencia</span><span>'+fmt(d.transferencia.total)+' ('+d.transferencia.count+')</span></div>'
  +'<div style="display:flex;justify-content:space-between"><span>Mixto</span><span>'+fmt(d.mixto.total)+' ('+d.mixto.count+')</span></div>'
  +'<div style="display:flex;justify-content:space-between"><span>Pesos MXN</span><span>'+fmt(d.mxn.total)+' ('+d.mxn.count+')</span></div>'
  +'<div style="display:flex;justify-content:space-between"><span>Dólares USD</span><span>$'+d.usd.total.toFixed(2)+' • '+fmt(d.usd.totalMXN)+' MXN ('+d.usd.count+')</span></div>'
  +'<div style="display:flex;justify-content:space-between"><span>Ventas</span><span>'+totalVentas+'</span></div><hr>';
  html+='<b>Por Banco / Terminal</b><br>';
  for(let b in (d.bancos||{})){html+='<div style="display:flex;justify-content:space-between"><span>'+b+' ('+d.bancos[b].count+')</span><span>'+fmt(d.bancos[b].total)+'</span></div>';}
  html+='<hr><b>Por Quién Atendió</b><br>';
  for(let u in (d.porUsuario||{})){html+=u+' - '+fmt(d.porUsuario[u].total)+' ('+d.porUsuario[u].count+')<br>';}
  html+='<hr><b>Conciliación Efectivo</b><br>';
  html+='Esperado en caja (Efectivo): '+fmt(d.efectivo.total)+'<br>Contado: '+fmt(c.contado)+'<br>Diferencia: '+fmt(c.diferencia)+'<br>Nota: '+(c.nota||'')+'<hr><b>Folios</b><br>'+(d.folios||[]).map(f=>f.fecha+' • '+f.metodo+' - '+f.terminal+' • '+f.folio+' • '+fmt(f.total)+' • '+f.atendidoPor+'<br>').join('')+'<hr><p style="text-align:center;font-size:12px">Gracias por tu trabajo 💖</p></body></html>';
  return html;
}
function imprimirCorteHistorial(idx){
  let c=cortes[idx];if(!c){alert('No hay corte para imprimir');return;}
  let w=window.open('','','width=400,height=700');w.document.write(generarHtmlCorte(c));w.document.close();setTimeout(()=>w.print(),300);
}
function imprimirUltimoCorte(){
  if(cortes.length===0){alert('Aún no has hecho ningún corte');return;}
  imprimirCorteHistorial(0);
}
function imprimirCorte(){imprimirUltimoCorte();}
function renderInv(){document.getElementById('listaInv').innerHTML=productos.map(p=>'<div style="display:flex;justify-content:space-between;align-items:center;padding:10px;border-bottom:1px solid #eee"><span style="display:flex;gap:10px;align-items:center">'+(p.img?'<img src="'+p.img+'" style="width:55px;height:55px;object-fit:cover;border-radius:10px">':'<span style="font-size:30px">'+(p.emoji||'🍬')+'</span>')+'<span><b>'+p.nombre+'</b><br><small>'+p.cat+' • '+fmt(p.precio)+' • Stock: '+p.stock+'</small></span></span><span><button onclick="sumStock('+p.id+',1)" style="padding:6px 10px;border-radius:8px;border:1px solid #ffd1e0;background:#fff;cursor:pointer">+1</button> <button onclick="sumStock('+p.id+',-1)" style="padding:6px 10px;border-radius:8px;border:1px solid #ffd1e0;background:#fff;cursor:pointer">-1</button> <button onclick="borrarProd('+p.id+')" style="padding:6px 10px;border-radius:8px;background:#ffe4ef;border:none;cursor:pointer">Borrar</button></span></div>').join('');}
function agregarProd(){let n=document.getElementById('invNombre').value.trim();let cat=document.getElementById('invCat').value;let pre=parseFloat(document.getElementById('invPrecio').value)||0;let st=parseInt(document.getElementById('invStock').value)||0;if(!n||pre<=0){alert('Nombre y precio válidos');return}productos.push({id:Date.now(),nombre:n,cat,precio:pre,stock:st,emoji:'🍬',img:fotoTemp||''});save();api('add_producto',{nombre:n,cat,precio:pre,stock:st,img:fotoTemp||''});renderInv();renderProductos();document.getElementById('invNombre').value='';document.getElementById('invPrecio').value='';document.getElementById('invStock').value='';document.getElementById('invImagen').value='';document.getElementById('previewImg').style.display='none';fotoTemp='';}
function sumStock(id,d){let p=productos.find(x=>x.id===id);p.stock=Math.max(0,p.stock+d);save();api('update_stock',{id:id,stock:p.stock});renderInv();renderProductos();}
function borrarProd(id){if(!confirm('¿Borrar este snack?'))return;productos=productos.filter(x=>x.id!==id);save();api('delete_producto',{id:id});renderInv();renderProductos();}
function renderReportes(){let total=ventas.reduce((a,v)=>a+v.total,0);document.getElementById('repResumen').innerHTML='Total vendido: <b>'+fmt(total)+'</b><br>Total ventas: <b>'+ventas.length+'</b><br>Acumulado sin cortar: <b>'+fmt(acumulado.total)+'</b><br>Cortes: <b>'+cortes.length+'</b>';document.getElementById('listaVentas').innerHTML=ventas.slice(0,50).map(v=>'<div style="padding:8px;border-bottom:1px solid #eee"><b>'+v.fecha+'</b> - '+fmt(v.total)+' - '+v.metodo+' '+(v.terminal?'- '+v.terminal:'')+' '+(v.folio?' - Folio: '+v.folio:'')+' - '+v.prendas+' snacks • Atendido por: <b>'+(v.atendidoPor||'')+'</b> '+(v.cel?' • 📱 '+v.cel:'')+'<br><small>'+(v.items?v.items.map(i=>i.cant+'x '+i.nombre).join(', '):'')+'</small> <button onclick="reenviarImagenWsp('+ventas.indexOf(v)+')" style="background:#25D366;color:#fff;border:none;padding:4px 10px;border-radius:8px;cursor:pointer;margin-left:6px">WhatsApp Imagen</button></div>').join('')||'';}
function reenviarImagenWsp(idx){let v=ventas[idx];if(!v)return;ultimaVenta=v;document.getElementById('celCliente').value=v.cel||'';enviarImagenWsp();}
function exportarCSV(){let csv='Fecha,Total,Metodo,Terminal,Folio,Moneda,Celular,AtendidoPor,Snacks,Productos\n'+ventas.map(v=>'"'+v.fecha+'",'+v.total+',"'+v.metodo+'","'+(v.terminal||'')+'","'+(v.folio||'')+'","'+v.moneda+'","'+(v.cel||'')+'","'+(v.atendidoPor||'')+'",'+v.prendas+',"'+(v.items?v.items.map(i=>i.cant+'x '+i.nombre).join('; '):'')+'"').join('\n');let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='ventas-yummy-snacks.csv';a.click();}
function borrarTodo(){let p=prompt('Escribe ADMIN para borrar todo');if(p!=='ADMIN'){alert('No se borró nada');return}localStorage.clear();location.reload();}
function agregarUsuario(){let n=document.getElementById('usuNombre').value.trim();let pa=document.getElementById('usuPass').value.trim();if(!n||!pa){alert('Nombre y contraseña');return}usuarios.push({nombre:n,pass:pa});save();api('add_usuario',{nombre:n,pass:pa});renderUsu();}
function renderUsu(){document.getElementById('listaUsu').innerHTML=usuarios.map((u,i)=>'<div style="padding:8px;border-bottom:1px solid #eee"><b>'+u.nombre+'</b> - **** <button onclick="usuarios.splice('+i+',1);save();renderUsu()" style="background:#ffe4ef;border:none;padding:4px 8px;border-radius:6px;cursor:pointer">Borrar</button></div>').join('')||'';}
document.getElementById('dolarInput').value=dolar;document.getElementById('dolarTxt').innerText=dolar.toFixed(2);
document.getElementById('loginPass').addEventListener('keypress',function(e){if(e.key==='Enter')entrar()});
actualizarAtendiendo();aplicarConfig();renderCats();renderProductos();renderTicket();calcular();toggleTerminal();
cargarDesdeBD();