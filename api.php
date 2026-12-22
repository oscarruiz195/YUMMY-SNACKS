<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');
$host='localhost'; $db='yummy_snacks'; $user='root'; $pass='';
try { $pdo=new PDO("mysql:host=$host;dbname=$db;charset=utf8mb4",$user,$pass); $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION); }
catch(Exception $e){ echo json_encode(['error'=>'No se pudo conectar a MySQL: '.$e->getMessage()]); exit; }
$action=$_GET['action']??'';
$input=json_decode(file_get_contents('php://input'),true)??[];
if($action==='load'){
  echo json_encode([
    'config'=>$pdo->query("SELECT * FROM configuracion ORDER BY id DESC LIMIT 1")->fetch(PDO::FETCH_ASSOC),
    'productos'=>$pdo->query("SELECT * FROM productos ORDER BY id")->fetchAll(PDO::FETCH_ASSOC),
    'usuarios'=>$pdo->query("SELECT nombre, pass FROM usuarios")->fetchAll(PDO::FETCH_ASSOC),
    'ventas'=>$pdo->query("SELECT * FROM ventas ORDER BY id DESC LIMIT 50")->fetchAll(PDO::FETCH_ASSOC),
    'cortes'=>$pdo->query("SELECT * FROM cortes ORDER BY id DESC LIMIT 50")->fetchAll(PDO::FETCH_ASSOC),
  ]); exit;
}
if($action==='save_config'){
  $st=$pdo->prepare("UPDATE configuracion SET nombre=?,direccion=?,telefono=?,mensaje=? WHERE id=1");
  $st->execute([$input['nombre'],$input['direccion'],$input['telefono'],$input['mensaje']]);
  echo json_encode(['ok'=>true]); exit;
}
if($action==='add_producto'){
  $st=$pdo->prepare("INSERT INTO productos (nombre,categoria,precio,stock,img) VALUES (?,?,?,?,?)");
  $st->execute([$input['nombre'],$input['cat'],$input['precio'],$input['stock'],$input['img']??'']);
  echo json_encode(['ok'=>true,'id'=>$pdo->lastInsertId()]); exit;
}
if($action==='update_stock'){
  $st=$pdo->prepare("UPDATE productos SET stock=? WHERE id=?"); $st->execute([$input['stock'],$input['id']]);
  echo json_encode(['ok'=>true]); exit;
}
if($action==='delete_producto'){
  $st=$pdo->prepare("DELETE FROM productos WHERE id=?"); $st->execute([$input['id']]);
  echo json_encode(['ok'=>true]); exit;
}
if($action==='add_usuario'){
  $st=$pdo->prepare("INSERT INTO usuarios (nombre,pass) VALUES (?,?)"); $st->execute([$input['nombre'],$input['pass']]);
  echo json_encode(['ok'=>true]); exit;
}
if($action==='cobrar'){
  $v=$input['venta'];
  $st=$pdo->prepare("INSERT INTO ventas (total,moneda,paga,metodo,terminal,folio,cambio,prendas,cel,atendido_por) VALUES (?,?,?,?,?,?,?,?,?,?)");
  $st->execute([$v['total'],$v['moneda'],$v['paga'],$v['metodo'],$v['terminal'],$v['folio'],$v['cambio'],$v['prendas'],$v['cel'],$v['atendidoPor']]);
  $venta_id=$pdo->lastInsertId();
  foreach($v['items'] as $it){
    $s=$pdo->prepare("INSERT INTO venta_detalle (venta_id,nombre,precio,cant) VALUES (?,?,?,?)");
    $s->execute([$venta_id,$it['nombre'],$it['precio'],$it['cant']]);
    $pdo->prepare("UPDATE productos SET stock=stock-? WHERE nombre=?")->execute([$it['cant'],$it['nombre']]);
  }
  echo json_encode(['ok'=>true,'id'=>$venta_id]); exit;
}
if($action==='corte'){
  $st=$pdo->prepare("INSERT INTO cortes (esperado,contado,diferencia,nota,cortado_por,desglose) VALUES (?,?,?,?,?,?)");
  $st->execute([$input['esperado'],$input['contado'],$input['diferencia'],$input['nota'],$input['cortadoPor'],json_encode($input['desglose'])]);
  echo json_encode(['ok'=>true]); exit;
}
echo json_encode(['error'=>'Acción no válida']);