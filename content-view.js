(() => {
  const setText=(node,value)=>{
    if(node.dataset.editId==='page.work.hint'&&!value.includes('\n'))value=value.replace(/,\s*/,'\n');
    const accents=node.dataset.editId==='page.081'?/жмяк|детали/giu:node.dataset.editId==='page.resume.label'?/мо[её] резюме/giu:null;
    node.replaceChildren();
    let position=0;
    for(const match of accents?value.matchAll(accents):[]){
      node.append(document.createTextNode(value.slice(position,match.index)));
      const span=document.createElement('span');span.className='text-accent';span.textContent=match[0];node.append(span);
      position=match.index+match[0].length;
    }
    node.append(document.createTextNode(value.slice(position)));
    node.toggleAttribute('data-edit-empty',!value.trim());
    if(node.tagName==='FIGCAPTION'){
      const button=node.previousElementSibling,img=button?.querySelector('img');
      if(img){
        img.alt=value;
        button.setAttribute('aria-label',value.trim()?'Увеличить: '+value:'Увеличить изображение');
      }
    }
  };
  function decorateCase(id,bind,caseDialog){
      bind(document.querySelector('#dialog-category'),'case.'+id+'.category');
      bind(document.querySelector('#dialog-title'),'case.'+id+'.title');
      const summary=document.querySelector('#dialog-summary');
      if(id==='crm'||id==='parser')delete summary.dataset.editId;
      else bind(summary,'case.'+id+'.summary');
      document.querySelectorAll('#dialog-description>div').forEach((block,i)=>{
        bind(block.querySelector('h3'),'case.'+id+'.block.'+i+'.heading');
        bind(block.querySelector('p'),'case.'+id+'.block.'+i+'.body');
      });
      document.querySelectorAll('#gallery figcaption:not([data-edit-id*=".presentation."])').forEach((cap,i)=>bind(cap,'case.'+id+'.caption.'+i));
      caseDialog.querySelectorAll('[data-edit-id^="case.'+id+'.presentation."]').forEach(node=>bind(node,node.dataset.editId));
  }
  window.portfolioContentView={setText,decorateCase};
})();
