import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const root=document.querySelector('#game');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9bc8dc);
scene.fog=new THREE.Fog(0x9bc8dc,90,260);
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.1,500);
camera.position.set(0,1.7,8);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
root.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9f4ff,0x526447,2.0));
const sun=new THREE.DirectionalLight(0xfff2d5,2.1);sun.position.set(-35,70,25);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-100;sun.shadow.camera.right=100;sun.shadow.camera.top=100;sun.shadow.camera.bottom=-100;scene.add(sun);

const mat=(color,roughness=.85,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const grass=mat(0x6e9d55),concrete=mat(0x8c9999),wall=mat(0xb6b9ae),blue=mat(0x507b8a),wood=mat(0x8b5c35),metal=mat(0x687b82,.42,.65),orange=mat(0xd87935);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(420,420),grass);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const grid=new THREE.GridHelper(420,84,0x496b43,0x66865a);grid.position.y=.015;scene.add(grid);
function box(x,y,z,sx,sy,sz,material=wall){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
box(0,3,-38,48,6,2,wall);box(-25,4,-15,2,8,48,wall);box(25,4,-15,2,8,48,wall);
box(-13,2,-24,10,4,10,blue);box(13,2,-24,10,4,10,concrete);
box(-42,5,12,16,10,18,wall);box(43,4,-4,18,8,14,blue);
for(let i=0;i<12;i++){const x=(i%4-1.5)*13,z=15+Math.floor(i/4)*12;box(x,1.5,z,5,3,5,i%2?concrete:wall)}
// Distant boundary walls keep the prototype arena readable.
box(0,7,-115,230,14,2,wall);box(-115,7,0,2,14,230,wall);box(115,7,0,2,14,230,wall);box(0,7,115,230,14,2,wall);

const player={pos:new THREE.Vector3(0,1.7,8),yaw:0,pitch:0,vel:new THREE.Vector3(),grounded:true};
camera.position.copy(player.pos);
const keys={};let pointerLocked=false,menuOpen=true,activeWeapon=1,held=null,health=100;
const props=[];const raycaster=new THREE.Raycaster();const center=new THREE.Vector2(0,0);
function makeProp(type,pos){let mesh,material=wood;
 if(type==='ball'){mesh=new THREE.Mesh(new THREE.SphereGeometry(.75,24,16),mat(0x668fa3,.45));}
 else if(type==='barrel'){mesh=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,1.5,16),metal);}
 else if(type==='cone'){mesh=new THREE.Mesh(new THREE.ConeGeometry(.55,1.5,16),orange);}
 else if(type==='column'){mesh=new THREE.Mesh(new THREE.BoxGeometry(1.2,3,1.2),concrete);}
 else {mesh=new THREE.Mesh(new THREE.BoxGeometry(type==='large'?2.6:1.5,type==='large'?2.6:1.5,type==='large'?2.6:1.5),wood);}
 mesh.position.copy(pos);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
 const item={mesh,vel:new THREE.Vector3(),mass:type==='large'?3:1};props.push(item);return item;
}
for(let i=0;i<6;i++)makeProp(i%2?'barrel':'crate',new THREE.Vector3(-5+i*2,1, -3));
function showMessage(t){const el=document.querySelector('#message');el.textContent=t;el.style.opacity=1;clearTimeout(showMessage.timer);showMessage.timer=setTimeout(()=>el.style.opacity=0,1300)}
function setWeapon(n){activeWeapon=n;const name=n===1?'GRAVITY GUN':'PHYSICS GUN';document.querySelector('#weapon-label').textContent=name;document.querySelector('#weapon-hud-name').textContent=name;showMessage(name)}
function openSpawn(){document.querySelector('#spawn-menu').classList.toggle('hidden');menuOpen=!document.querySelector('#spawn-menu').classList.contains('hidden')}
function beginGame(){document.querySelector('#main-menu').classList.add('hidden');document.querySelector('#hud').classList.remove('hidden');menuOpen=false;renderer.domElement.requestPointerLock?.();showMessage('WELCOME TO THE SANDBOX')}
document.querySelector('#play-button').addEventListener('click',beginGame);
document.querySelector('#spawn-toggle').addEventListener('click',openSpawn);
document.querySelector('#spawn-close').addEventListener('click',()=>document.querySelector('#spawn-menu').classList.add('hidden'));
document.querySelector('#weapon-toggle').addEventListener('click',()=>setWeapon(activeWeapon===1?2:1));
document.querySelectorAll('[data-prop]').forEach(b=>b.addEventListener('click',()=>{const dir=new THREE.Vector3(0,0,-1).applyEuler(camera.rotation);makeProp(b.dataset.prop,camera.position.clone().add(dir.multiplyScalar(4)).setY(1.2));document.querySelector('#spawn-menu').classList.add('hidden');showMessage('PROP SPAWNED')}));
document.addEventListener('pointerlockchange',()=>{pointerLocked=document.pointerLockElement===renderer.domElement});
document.addEventListener('mousemove',e=>{if(!pointerLocked||menuOpen)return;player.yaw-=e.movementX*.002;player.pitch-=e.movementY*.002;player.pitch=THREE.MathUtils.clamp(player.pitch,-1.45,1.45)});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyQ'&&!e.repeat)openSpawn();if(e.code==='Digit1')setWeapon(1);if(e.code==='Digit2')setWeapon(2);if(e.code==='Escape')document.querySelector('#spawn-menu').classList.add('hidden')});
document.addEventListener('keyup',e=>keys[e.code]=false);
function useWeapon(){if(menuOpen)return;if(held){held.vel.copy(new THREE.Vector3(0,0,-1).applyEuler(camera.rotation).multiplyScalar(17));held=null;showMessage('OBJECT THROWN');return}
 raycaster.setFromCamera(center,camera);const hits=raycaster.intersectObjects(props.map(p=>p.mesh),false);if(!hits.length)return;const p=props.find(x=>x.mesh===hits[0].object);if(activeWeapon===1){held=p;showMessage('OBJECT GRABBED')}else{p.vel.set(0,5,-8).applyEuler(new THREE.Euler(0,player.yaw,0));showMessage('PHYSICS PUSH')}}
renderer.domElement.addEventListener('mousedown',e=>{if(e.button===0){if(!pointerLocked&& !menuOpen)renderer.domElement.requestPointerLock?.();else useWeapon()}});
document.addEventListener('contextmenu',e=>e.preventDefault());
const joystick=document.querySelector('#joystick'),stick=document.querySelector('#stick');let joy={x:0,y:0};let joyId=null;
joystick.addEventListener('pointerdown',e=>{joyId=e.pointerId;joystick.setPointerCapture(joyId);moveJoy(e)});
joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyId)moveJoy(e)});
function moveJoy(e){const r=joystick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const len=Math.hypot(dx,dy),max=36;if(len>max){dx=dx/len*max;dy=dy/len*max}joy.x=dx/max;joy.y=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`}
function endJoy(){joy={x:0,y:0};joyId=null;stick.style.transform='translate(0,0)'}
joystick.addEventListener('pointerup',endJoy);joystick.addEventListener('pointercancel',endJoy);
document.querySelector('#mobile-jump').addEventListener('pointerdown',()=>{if(player.grounded){player.vel.y=7;player.grounded=false}});
document.querySelector('#mobile-use').addEventListener('pointerdown',useWeapon);
let touchLook=null;
renderer.domElement.addEventListener('touchstart',e=>{if(e.touches.length&&e.touches[0].clientX>innerWidth*.38)touchLook={x:e.touches[0].clientX,y:e.touches[0].clientY,id:e.touches[0].identifier}},{passive:true});
renderer.domElement.addEventListener('touchmove',e=>{if(!touchLook)return;for(const t of e.changedTouches){if(t.identifier===touchLook.id){player.yaw-=(t.clientX-touchLook.x)*.004;player.pitch-=(t.clientY-touchLook.y)*.004;player.pitch=THREE.MathUtils.clamp(player.pitch,-1.4,1.4);touchLook.x=t.clientX;touchLook.y=t.clientY}}},{passive:true});
renderer.domElement.addEventListener('touchend',e=>{for(const t of e.changedTouches)if(t.identifier===touchLook?.id)touchLook=null},{passive:true});
const clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
 if(!menuOpen){const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y;const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;const move=new THREE.Vector3(side,0,-forward);if(move.lengthSq()>1)move.normalize();move.applyAxisAngle(new THREE.Vector3(0,1,0),player.yaw);player.pos.addScaledVector(move,7*dt);
 player.vel.y-=19*dt;player.pos.y+=player.vel.y*dt;if(player.pos.y<1.7){player.pos.y=1.7;player.vel.y=0;player.grounded=true}
 player.pos.x=THREE.MathUtils.clamp(player.pos.x,-105,105);player.pos.z=THREE.MathUtils.clamp(player.pos.z,-105,105);
 camera.position.copy(player.pos);camera.rotation.order='YXZ';camera.rotation.set(player.pitch,player.yaw,0);
 }
 for(const p of props){if(p===held)continue;p.vel.y-=12*dt;p.mesh.position.addScaledVector(p.vel,dt);if(p.mesh.position.y<.75){p.mesh.position.y=.75;p.vel.y=Math.max(0,p.vel.y)*-.25;p.vel.x*=.96;p.vel.z*=.96}p.vel.multiplyScalar(Math.max(0,1-dt*.18))}
 if(held){const target=camera.position.clone().add(new THREE.Vector3(0,0,-3).applyEuler(camera.rotation));held.mesh.position.lerp(target,.22);held.vel.set(0,0,0)}
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))});
