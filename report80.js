/* Quantelligence AI | Local report export. No analytics, external assets or network calls. */
(() => {
  'use strict';
  const mark = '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';
  const regular = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const bold = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
  const W=595.28, H=841.89, L=39, R=W-L, span=R-L, last=773;
  const navy='061b33', ink='0a243f', muted='425f76', teal='067276', light='80eaed', rule='d2e0eb';
  const palette = {
    ok:['e6f8f5','00675f'], warn:['fff4df','8c4705'], neutral:['eaf3fa','175381']
  };
  const clean = input => String(input ?? '').replace(/\r\n?/g, '\n')
    .replace(/[\u2010-\u2014\u2212]/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2026/g, '...').replace(/\u2192/g, '->').replace(/\u2190/g, '<-').replace(/\u2260/g, '!=')
    .replace(/\u20bf/g, 'BTC').replace(/\u00a0/g, ' ').replace(/\t/g,'    ')
    .replace(/[^\x20-\x7e\n\xa0-\xff]/gu, c=>'[U+'+c.codePointAt(0).toString(16).toUpperCase()+']');
  // Literal PDF strings only. Keep the stream byte count independent of Unicode.
  const literal = s => '('+s.replace(/[()\\\x00-\x1f\x7f-\xff]/g,c=>'\\'+c.charCodeAt(0).toString(8).padStart(3,'0'))+')';
  const n = value => String(Math.round(value*1000)/1000);
  const color = rgb => rgb.match(/../g).map(c=>n(parseInt(c,16)/255)).join(' ');
  function unit(ch,f){
    if(f==='M')return 600;
    if(ch==='·')return 278;
    return (f==='B'?bold:regular)[ch.charCodeAt(0)-32] || 1000;
  }
  function width(s,f,size){
    let u=0;
    for(const c of s)u+=unit(c,f);
    return u*size/1000;
  }
  function wrap(s,f,size,available){
    const limit=(available-.75)*1000/size;
    const out=[];
    for(const p of s.split('\n')){
      if(!p.length){out.push('');continue}
      let start=0;
      while(start<p.length){
        let end=start,gap=-1,u=0;
        while(end<p.length && (u+=unit(p[end],f))<=limit){
          if(p[end]===' ')gap=end;
          end++;
        }
        if(end===p.length){out.push(p.slice(start));break}
        if(gap>start)end=gap;
        if(end===start)end++;
        out.push(p.slice(start,end));
        start=end+(p[end]===' '?1:0);
      }
    }
    return out;
  }
  function timeFor(spec){
    const date=spec.createdAt ? new Date(spec.createdAt) : new Date();
    if(!Number.isFinite(date.getTime()))throw new TypeError('Invalid report date');
    return date.toISOString().slice(0,19);
  }
  function layout(s,iso){
    const pages=[];
    const demo=!!s.demo;
    const stamp=iso.replace('T',' ')+' UTC';
    const name=clean(String(s.network || 'Multi-network').toUpperCase());
    if(name.includes('\n') || width(name,'B',9)>260)throw new RangeError('Invalid network label');
    const heading=clean(s.title || 'Transaction check');
    const [tint,accent]=palette[s.tone==='ok'?'ok':s.tone==='warn'?'warn':'neutral'];
    let y,cmd;
    const put=v=>cmd.push(v);
    function box(x,top,w,h,fill){
      put(color(fill)+' rg '+n(x)+' '+n(H-top-h)+' '+n(w)+' '+n(h)+' re f');
    }
    function line(x1,t1,x2,t2,c=rule,w=.6){
      put(color(c)+' RG '+n(w)+' w '+n(x1)+' '+n(H-t1)+' m '+n(x2)+' '+n(H-t2)+' l S');
    }
    function text(t,x,baseline,font='R',size=10,c=ink,alignRight=false){
      if(!t)return;
      const left=alignRight?x-width(t,font,size):x;
      put('BT /'+font+' '+n(size)+' Tf '+color(c)+' rg 1 0 0 1 '+n(left)+' '+n(H-baseline)+' Tm '+literal(t)+' Tj ET');
    }
    const seq=i=>String(i).padStart(2,'0');
    function next(){
      cmd=[];pages.push(cmd);
      const first=pages.length===1;
      const lines=first?wrap(heading,'B',23,span):[];
      if(lines.length>5)throw new RangeError('Report title too long');
      const band=first?98+Math.max(0,lines.length-1)*26:63;
      box(0,0,W,band,navy);
      box(0,band,W,2.4,'38cfce');
      put('q 32 0 0 32 '+n(L)+' '+n(H-48)+' cm /Logo Do Q');
      text('Quantelligence AI',L+40,37,'B',14,'ffffff');
      const badge=demo?'EXAMPLE REPORT':'ANALYSIS REPORT';
      line(R-width(badge,'B',9)-18,28,R-width(badge,'B',9)-7,28,light,2.3);
      text(badge,R,31,'B',9,light,true);
      if(demo)text('For demonstration only',R,44,'R',8.5,'c9e6f5',true);
      lines.forEach((v,i)=>text(v,L,78+i*26,'B',23,'ffffff'));
      y=band+23;
      text(name,L,y,'B',9,teal);
      text('Generated '+stamp,R,y,'R',9,muted,true);
      y+=16;
    }
    function ensure(h){if(y+h>last)next()}
    next();
    const status=wrap(clean(s.status || 'Check results'),'B',15,span-35);
    const summary=s.summary?wrap(clean(s.summary),'R',10.7,span-35):[];
    let pos=0,from=0;
    do{
      const first=pos===0;
      const max=last-y-23;
      const titleCount=Math.min(status.length-pos,Math.floor(max/18));
      const messageCount=Math.min(summary.length-from,Math.max(0,Math.floor((max-titleCount*18-4)/15)));
      const h=23+titleCount*18+(messageCount?4+messageCount*15:0);
      box(L,y,span,h,tint);
      box(L,y,3,h,accent);
      let base=y+12;
      for(let i=0;i<titleCount;i++){
        text(status[pos++],L+17,base+13,'B',15,accent);base+=18;
      }
      if(first && messageCount)base+=4;
      for(let i=0;i<messageCount;i++){
        text(summary[from++],L+17,base+10,'R',10.7,ink);base+=15;
      }
      y+=h+16;
      if(pos<status.length || from<summary.length)next();else break;
    }while(true);
    function measure(row){
      if(!Array.isArray(row))throw new TypeError('Expected a report row');
      const label=clean(row[0]), value=clean(row[1]);
      const code=/(?:[A-Za-z0-9]{24}|[A-Fa-f0-9]{16})/.test(value);
      const font=code?'M':'R',size=code?9.2:10.4;
      const wide=code && value.split(/\s/).some(t=>width(t,font,size)>span-145);
      const l=wrap(label,'B',9.5,wide?span-4:129);
      const v=wrap(value,font,size,wide?span-4:span-145);
      const count=wide?l.length+v.length:Math.max(l.length,v.length);
      return {l,v,font,size,wide,count};
    }
    const sections=Array.isArray(s.sections)?s.sections:[];
    let section=0;
    for(const item of sections){
      if(!Array.isArray(item?.rows) || !item.rows.length) continue;
      section++;
      const rows=item.rows.map(measure);
      const title=clean(item.title||'Details');
      const headingHeight=wrap(title,'B',13,span-35).length*16+15;
      if(headingHeight>100)throw new RangeError('Section title too long');
      const estimate=rows.reduce((h,r)=>h+r.count*14+13,headingHeight);
      const priority=estimate<=211?estimate:headingHeight+Math.min(rows[0].count*14+13,112);
      ensure(priority);
      function sectionTitle(cont){
        const label=seq(section);
        const lines=wrap(title+(cont?' (continued)':''),'B',13,span-35);
        text(label,L,y+13,'B',10,teal);
        for(const str of lines){text(str,L+29,y+13,'B',13);y+=16}
        y+=9;
        line(L,y,R,y,'91abba',.85);
      }
      sectionTitle(false);
      for(const row of rows){
        const {l,v,font,size,wide,count}=row;
        if(y+count*14+13>last && y>180 && count*14+13<last-150){
          next();sectionTitle(true);
        }
        let offset=0;
        while(offset<count){
          const take=Math.min(count-offset,Math.floor((last-y-13)/14));
          if(take<=0){
            next();sectionTitle(true);
            continue;
          }
          for(let i=0;i<take;i++){
            const index=i+offset, baseline=y+17+14*i;
            if(index<l.length)text(l[index],L+1,baseline,'B',9.5,muted);
            const vi=wide?index-l.length:index;
            if(vi>=0 && vi<v.length)text(v[vi],wide?L+1:L+143,baseline,font,size,ink);
          }
          y+=take*14+13;
          line(L,y,R,y);
          offset+=take;
        }
      }
      y+=15;
    }
    const note=clean(s.note || 'This report records the result of a check. It cannot certify a payment.');
    const body=wrap(note,'R',9.5,span-30);
    const privacy=wrap('This PDF may include transaction details. Review it before sharing.','B',9.2,span-30);
    const all=body.map(v=>[v,'R',9.5]).concat(privacy.map(v=>[v,'B',9.2]));
    let i=0;
    while(i<all.length){
      ensure(Math.min(43+14*(all.length-i),220));
      const count=Math.min(all.length-i,Math.floor((last-y-43)/14));
      box(L,y,span,43+14*count,'f0f5f8');
      text(i?'Scope and privacy (continued)':'Scope and privacy',L+15,y+20,'B',10,teal);
      for(let j=0;j<count;j++){
        const [t,f,z]=all[i++];
        text(t,L+15,y+37+j*14,f,z,muted);
      }
      y+=43+count*14;
    }
    for(let i=0;i<pages.length;i++){
      cmd=pages[i];
      line(L,793,R,793,'c3d6e1',.8);
      text('quantelligenceai.pages.dev',L,812,'B',9,teal);
      text('Generated on this device',L+144,812,'R',8.7,muted);
      text('Page '+(i+1)+' of '+pages.length,R,812,'R',9,muted,true);
    }
    return pages.map(c=>c.join('\n')+'\n');
  }

  function bytes(s){
    const iso=timeFor(s);
    const pages=layout(s,iso);
    const objs=['','<< /Type /Catalog /Pages 2 0 R >>','',
      ...['Helvetica','Helvetica-Bold','Courier'].map(f=>'<< /Type /Font /Subtype /Type1 /BaseFont /'+f+' /Encoding /WinAnsiEncoding >>')];
    const stream=(dict,data)=>'<< '+dict+' /Length '+data.length+' >>\nstream\n'+data+'\nendstream';
    objs.push(stream('/Type /XObject /Subtype /Image /Width 144 /Height 144 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode',atob(mark)));
    const kids=[];
    for(const content of pages){
      const index=objs.length;
      kids.push(index+' 0 R');
      objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /R 3 0 R /B 4 0 R /M 5 0 R >> /XObject << /Logo 6 0 R >> >> /Contents '+(index+1)+' 0 R >>',stream('',content));
    }
    objs[2]='<< /Type /Pages /Count '+pages.length+' /Kids ['+kids.join(' ')+'] >>';
    const info=objs.length;
    objs.push('<< /Creator (Quantelligence AI) /Title (Quantelligence AI '+(s.demo?'example':'analysis')+' report) /CreationDate (D:'+iso.replace(/\D/g,'')+'Z) >>');
    const chunks=['%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'];
    let length=chunks[0].length;
    const offsets=['0000000000 65535 f '];
    for(let i=1;i<objs.length;i++){
      offsets.push(String(length).padStart(10,'0')+' 00000 n ');
      const block=i+' 0 obj\n'+objs[i]+'\nendobj\n';
      chunks.push(block);length+=block.length;
    }
    chunks.push('xref\n0 '+objs.length+'\n'+offsets.join('\n')+'\ntrailer\n<< /Size '+objs.length+' /Root 1 0 R /Info '+info+' 0 R >>\nstartxref\n'+length+'\n%%EOF\n');
    const pdf=chunks.join('');
    const output=new Uint8Array(pdf.length);
    for(let i=0;i<pdf.length;i++)output[i]=pdf.charCodeAt(i);
    return output;
  }
  function download(spec){
    const file=new Blob([bytes(spec)],{type:'application/pdf'});
    const url=URL.createObjectURL(file);
    try{
      const link=document.createElement('a');
      link.download='Quantelligence-'+(spec.demo?'Example-':'')+String(spec.network||'Check').replace(/[^a-zA-Z0-9-]/g,'-')+'-'+timeFor(spec).slice(0,10)+'.pdf';
      link.href=url;
      link.rel='noopener';
      document.body.appendChild(link);
      try{link.click()}finally{link.remove()}
    }finally{setTimeout(()=>URL.revokeObjectURL(url),60000)}
  }
  window.QAIReport80=Object.freeze({bytes,download});
})();
