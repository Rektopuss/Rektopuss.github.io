// The QR always points to https://rektopussmedia.com/saderam (version 4, Q).
const qr = ["111111100000010001111011001111111","100000101000101110100111101000001","101110101011111001010111101011101","101110100100101010011111001011101","101110100010101101001001001011101","100000100101011100011010101000001","111111101010101010101010101111111","000000000110000001101001000000000","011101100011001101010100000000110","001110000111000000111111001101101","011000100111100101001001011111011","110110011000101110111000100101001","100100110111011010100100110111011","011110000100101110100011110100110","000001101100011000100001001011000","010000000010011101011111011000100","111000111100101000111110111011100","001010010001100110001101101011011","111101110100100101101010000110110","000100011101000010100100000010010","101101111000111001011001000001110","100011011001010010100100101001001","000000111001010110000101101100111","010100010001010100110000111011011","101001111001100111100011111111000","000000001111011101010011100011000","111111100101111000011011101010000","100000101101101111101111100011101","101110100000101110011001111110110","101110101101110000011001000100011","101110101011000111110001101101000","100000101011001011010011101110001","111111100101011011100101000010100"];
const lime='#c4ff00', white='#fff9ff';
const number=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ');

function box(c,x,y,w,h,r,fill,edge){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
  if(edge){c.lineWidth=2;c.strokeStyle=edge;c.stroke()}
}
function type(c,text,x,y,size,color=white,weight=800,align='center',width=940){
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
  c.font=weight+' '+size+'px system-ui, sans-serif';
  c.fillText(text,x,y,width);
}
function star(c,x,y,r,color){
  c.save();c.translate(x,y);c.beginPath();
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4, len=i%2?r*.24:r;
    c.lineTo(Math.cos(a)*len,Math.sin(a)*len);
  }
  c.closePath();c.fillStyle=color;c.fill();c.restore();
}

// Reuse the same ribbon and enamel medal on the page and in the exported image.
function medal(c,place){
  c.save();c.translate(240,150);
  for(const d of [-1,1]){
    c.save();c.scale(d,1);
    c.fillStyle='#ff2889';c.beginPath();c.moveTo(20,56);c.lineTo(91,30);
    c.lineTo(142,141);c.lineTo(91,126);c.lineTo(68,170);c.closePath();c.fill();
    c.strokeStyle='#ff85c6';c.lineWidth=7;c.beginPath();c.moveTo(56,60);c.lineTo(96,143);c.stroke();
    c.restore();
  }
  const shade=c.createLinearGradient(-68,-125,70,95);
  for(const [at,color] of [[0,'#fffada'],[.24,'#ffec82'],[.5,'#ffb319'],[.74,'#fff185'],[1,'#ff9017']])shade.addColorStop(at,color);
  for(const [r,y,color] of [[118,8,'#b84c17'],[118,-2,shade],[99,-2,'#b8690b'],[94,1,'#fffac1'],[90,1,'#340f44']]){
    c.beginPath();c.arc(0,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  type(c,place+'.',4,-9,116,shade,950);
  type(c,'VIETA',0,53,24,'#ffdd61',900);
  for(const d of [-1,1]){
    star(c,172*d,-20,22,lime);star(c,137*d,-93,13,white);star(c,208*d,44,10,'#ff65b7');
  }
  star(c,-84,-84,26,white);c.restore();
}
function renderCard(result,logo){
  const {episode,rows,points,unit,hits,place}=result;
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=1920;
  const c=canvas.getContext('2d');
  const bg=c.createRadialGradient(540,570,35,540,580,1280);
  bg.addColorStop(0,'#8e298c');bg.addColorStop(.52,'#481553');bg.addColorStop(1,'#180921');
  c.fillStyle=bg;c.fillRect(0,0,1080,1920);
  c.save();c.translate(540,540);
  for(let i=0;i<26;i++){
    c.rotate(Math.PI*2/26);c.fillStyle='#ff81cd0b';c.beginPath();
    c.moveTo(0,0);c.lineTo(-80,-1480);c.lineTo(80,-1480);c.fill();
  }
  c.restore();
  c.fillStyle='#ff88ce44';
  for(let x=0;x<1080;x+=21)for(let y=0;y<1920;y+=21){
    const r=4-Math.min(x,1080-x)/50-Math.min(y,1920-y)/240;
    if(r>0){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  }
  for(const d of [-1,1]){
    c.save();c.translate(540,0);c.scale(d,1);
    for(let i=0;i<16;i++){
      c.save();c.translate(225+(i*137+d*33+300)%300,355+(i*89+d*21)%487);
      c.rotate(i*2.35);box(c,-5,-14,10,28,2,['#ff5db0','#efcb49','#b7ff51','#eb91ff'][i%4]);c.restore();
    }
    c.restore();
  }
  c.drawImage(logo,245,194,590,94.4);
  type(c,episode+'. SĒRIJA',540,346,35,'#ffd7fa',800);
  c.save();c.translate(300,373);medal(c,place);c.restore();
  c.save();c.shadowColor='#21092588';c.shadowOffsetY=12;
  type(c,number(points),540,790,181,white,950,'center',900);c.restore();
  type(c,unit.toUpperCase(),540,902,40,lime,900);
  box(c,76,977,928,474,48,'#210c2ff5','#b55dbe');
  type(c,'PAREIZĀS ATBILDES',130,1040,32,'#e1bdea',800,'left');
  type(c,hits+' / 15',946,1040,43,white,900,'right');
  box(c,127,1092,826,2,1,'#774680');
  rows.forEach((row,i)=>{
    const y=1146+i*83, ink=row.you?'#220e32':white;
    if(row.you)box(c,102,y-38,876,77,20,lime);
    type(c,row.rank+'.',151,y,42,row.you?ink:'#dbabed',800);
    type(c,row.you?'Es':row.name,213,y,44,ink,800,'left',470);
    type(c,number(row.points),946,y,46,ink,900,'right',245);
  });
  box(c,88,1500,205,205,14,'#fff');
  c.fillStyle='#190920';
  qr.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')c.fillRect(108+x*5,1520+y*5,5,5)}));
  type(c,'Vari mani pārspēt?',333,1564,63,lime,900,'left',665);
  type(c,'rektopussmedia.com/saderam',333,1641,41,white,650,'left',665);
  return canvas;
}

const icon=path=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
export async function finishCard(section,result){
  const find=s=>section.querySelector(s);
  medal(find('canvas').getContext('2d'),result.place);
  const share=find('#share'),download=find('#download'),preview=find('#preview'),note=find('#shareNote');
  const dialog=find('dialog'),image=find('dialog img');
  const filename='Saderam-'+result.episode+'.png';
  const inspect=()=>dialog.showModal();
  find('#dismiss').onclick=()=>dialog.close();
  preview.onclick=inspect;
  try {
    const logo=document.querySelector('header img');
    await logo.decode();
    if(!section.isConnected)return;
    const canvas=renderCard(result,logo);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob)throw Error('PNG');
    if(!section.isConnected)return;
    const url=URL.createObjectURL(blob);
    const cleanup=new MutationObserver(()=>{
      if(section.isConnected)return;
      cleanup.disconnect();URL.revokeObjectURL(url);
    });
    cleanup.observe(section.parentNode,{childList:true});
    image.src=url;
    for(const a of section.querySelectorAll('a[download]')){
      a.href=url;a.download=filename;
      a.innerHTML=icon('M12 3v12m-5-5 5 5 5-5 M4 15v5h16v-5')+'Saglabāt attēlu';
    }
    download.hidden=false;
    preview.disabled=false;
    const file=new File([blob],filename,{type:'image/png'});
    const payload={files:[file]};
    let supported=false;
    try{supported=!!(navigator.share && navigator.canShare?.(payload))}catch{}
    share.disabled=false;
    share.innerHTML=icon('M12 15V3m-5 5 5-5 5 5 M5 10H3v11h18V10h-2')+'Dalīties ar rezultātu';
    share.onclick=async()=>{
      if(!supported){inspect();return}
      try{await navigator.share(payload);window.trackShow?.('result_shared',result.episode,undefined,result.demo)}
      catch(e){if(e.name!=='AbortError' && section.isConnected)inspect()}
    };
    if(!supported)preview.hidden=true;
  }catch(error){
    console.error(error);
    share.hidden=true;preview.hidden=true;
    note.textContent='Attēlu neizdevās izveidot. Saglabā ekrānuzņēmumu vai pārlādē lapu.';
  }
}
