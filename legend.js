'use strict';
/* 角色采用原版立绘首帧；无独立素材的道具采用游戏外观 PNG。 */
(function () {
  const dlg = document.getElementById('legend'), list = document.getElementById('legend-list');
  const tabs = ['legend-actors','legend-items'].map(id => document.getElementById(id));
  const groups = [
    [0,'玩家角色','', [['朱厚照','你','普通形态，自动向前跑。','Zhuhouzhao'],['威武大将军 · 朱寿','变身','拾印后变身 6 秒，加速奔跑，可撞碎障碍。','Zhushou']]],
    [0,'可以接触的同伴','friend',[['谷大用','接驾','主动碰他才会跟随；遇险替你挡一次。','Gudayong_standing']]],
    [0,'需要避开的角色与首领','danger',[['守关侍卫','跳过','在地面拦路，提前起跳越过他。','Shiwei'],['巡关御史 · 张钦','追击','跳过巡逻的他。无护驾时普通形态碰到他会触发追击，可引他撞上地面障碍。','Zhangqin_standing'],['首辅 · 杨廷和','第五幕','本人可直接跑过；要躲的是他掷出的朱笔批注。','Yangtinghe_stand']]],
    [1,'可以拾取','friend',[['大将军印','拾取','金色方印，红色印钮。碰到即变身朱寿。','seal']]],
    [1,'需要避开','danger',[['横式广锁','跳过','地上的黄铜长锁不是道具，跳过去。','lock'],['飞行奏折','别跳','白纸红纹从半空飞来，贴地跑，让它从头顶过去。','paper'],['掉落奏折','看落点','第五幕折子会翻滚下坠；避开落点，落地后跳过。','paper'],['千斤闸','从下穿过','屏幕右缘闪双叹号预警。闸升高后贴地跑，别跳向闸叶。','gate'],['朱笔批注','看红影','脚下亮红影就跳，头顶亮红影别跳。红影只预警，卷轴才会命中。','red']]]
  ];
  function element(tag,text,parent){const e=document.createElement(tag);if(text)e.textContent=text;parent.appendChild(e);return e;}
  function select(tab){tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(tab===i)));list.textContent='';
    for(const [idx,title,cl,rows] of groups){if(idx!==tab)continue;const section=element('section','',list);section.className=cl;element('h3',title,section);
      for(const [name,badge,desc,key] of rows){const row=element('article','',section),img=element('img','',row);img.alt='';img.src='legend-icons/'+key+'.png';const body=element('div','',row);element('b',name,body);element('small',badge,body);element('p',desc,body);}}
    list.scrollTop=0;}
  /* v1.5.3：:has(#legend[open]) 需 Chrome 105+，改为打开/关闭时切换 body class（CSS: body.legend-open） */
  window.openGameLegend=function(){if(!dlg||dlg.open)return;select(0);dlg.showModal();if(document.body&&document.body.classList)document.body.classList.add('legend-open');document.getElementById('legend-close').focus();};
  document.getElementById('legend-close').addEventListener('click',()=>dlg.close());tabs.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
  dlg.addEventListener('close',()=>{if(document.body&&document.body.classList)document.body.classList.remove('legend-open');});
  let escHeld=false;
  window.addEventListener('keydown',e=>{if(escHeld&&e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();return;}if(!dlg.open)return;if(e.key==='Escape'){e.preventDefault();escHeld=true;dlg.close();}if(['Escape','p','P','w','W',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown'].includes(e.key)){if(e.key===' '&&document.activeElement.tagName==='BUTTON'&&!e.repeat){e.preventDefault();document.activeElement.click();}e.stopImmediatePropagation();}},true);
  window.addEventListener('keyup',e=>{if(e.key==='Escape')escHeld=false;if(dlg.open)e.stopImmediatePropagation();},true);window.addEventListener('blur',()=>{escHeld=false;});
  /* v1.5.3 战报文案弹窗：容器禁用浏览器剪贴板写接口，
     改为展示可选中文本（textarea readonly），由用户长按 / 选中后手动复制 */
  const cbox=document.getElementById('copybox'), cboxText=document.getElementById('copybox-text');
  if(cbox&&cboxText){
    window.openCopyBox=function(text){
      if(typeof cbox.showModal!=='function')return false;
      cboxText.value=String(text==null?'':text);
      if(!cbox.open)cbox.showModal();
      try{cboxText.focus();}catch(e){}
      try{cboxText.select();}catch(e){}
      return true;
    };
    document.getElementById('copybox-close').addEventListener('click',()=>cbox.close());
    cbox.addEventListener('close',()=>{try{cboxText.blur();}catch(e){}});
    window.addEventListener('keydown',e=>{
      if(!cbox.open)return;
      if(e.key==='Escape'){e.preventDefault();cbox.close();e.stopImmediatePropagation();return;}
      if(e.key===' '&&document.activeElement&&document.activeElement.tagName==='BUTTON'&&!e.repeat){e.preventDefault();document.activeElement.click();}
      if(['Escape','p','P','w','W',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown'].includes(e.key)){e.stopImmediatePropagation();}
    },true);
    window.addEventListener('keyup',e=>{if(cbox.open)e.stopImmediatePropagation();},true);
  }
})();
