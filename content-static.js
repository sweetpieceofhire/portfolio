(() => {
  const {setText, decorateCase} = window.portfolioContentView;
  const apply = (node, value) => { if(typeof value==='string')setText(node,value); };
  document.querySelectorAll('[data-edit-id="page.work.hint"]').forEach(node=>setText(node,node.textContent));
  const pending=fetch(new URL('content.json',document.currentScript.src)).then(r=>{
    if(!r.ok)throw new Error('Content unavailable');
    return r.json();
  });
  let values={};
  let activeCase;
  const decorate=id=>decorateCase(id,(node,key)=>{
    if(!node)return;
    node.dataset.editId=key;
    apply(node,values[key]);
  },document.querySelector('#case-dialog'));
  window.portfolioTextEditor={decorateCase(id){activeCase=id;decorate(id);}};
  pending.then(content=>{
    values=content.values;
    document.querySelectorAll('[data-edit-id]').forEach(node=>apply(node,values[node.dataset.editId]));
    if(activeCase)decorate(activeCase);
    document.dispatchEvent(new CustomEvent('resume:hh-links',{detail:content.hhLinks}));
  }).catch(error=>console.error(error));
})();
