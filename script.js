  // Simple client-only mini social app.
    // Data model: posts in localStorage. Each post: {id, user:{name,avatarColor}, caption, imageDataUrl, likes:Set of names, comments:[{name,text}] , createdAt}

    const qs = s => document.querySelector(s);
    const qsa = s => document.querySelectorAll(s);

    // state and utilities
    let state = { currentUser: null, posts: [] };
    const LS_KEY = 'minigram.v1';

    function uid(len=8){ return Math.random().toString(36).slice(2,2+len) }

    // load/save
    function save(){ localStorage.setItem(LS_KEY, JSON.stringify(state)); }
    function load(){ const s = localStorage.getItem(LS_KEY); if(s){ try{ state = JSON.parse(s); }catch(e){ console.warn(e) } } }

    // init
    load();

    // if no posts, seed with demo posts
    if(!state.posts || state.posts.length===0){
      state.posts = [
        {
          id: uid(),
          user:{name:'MiniGram', avatarColor:'#ff5a87'},
          caption:'Welcome to MiniGram! Upload photos, like, and comment. This is a demo post to get you started.',
          imageDataUrl: 'https://images.unsplash.com/photo-1503023345310-bd7c1de61c7d?w=1200&q=60',
          likes:[],
          comments:[{name:'Alex',text:'Looks great!'}],
          createdAt: Date.now()-1000*60*60
        }
      ];
      save();
    }

    // helpers to render
    function renderUserArea(){
      const userArea = qs('#userArea');
      userArea.innerHTML = '';
      if(state.currentUser){
        const btn = document.createElement('button'); btn.className='btn ghost'; btn.textContent='Logout';
        btn.onclick = ()=>{ state.currentUser = null; save(); renderAll(); };
        const avatar = document.createElement('div'); avatar.className='avatar'; avatar.style.width='36px'; avatar.style.height='36px'; avatar.style.borderRadius='8px'; avatar.textContent = state.currentUser.name[0].toUpperCase(); if(state.currentUser.avatarColor) avatar.style.background = state.currentUser.avatarColor;
        userArea.appendChild(avatar);
        userArea.appendChild(btn);
        qs('#loginBtn').style.display='none';
      }else{
        qs('#loginBtn').style.display='inline-block';
      }
    }

    function renderProfileSidebar(){
      qs('#sideName').textContent = state.currentUser ? state.currentUser.name : 'Guest';
      qs('#sideSub').textContent = state.currentUser ? 'Logged in' : 'Not logged in';
      qs('#sideAvatar').textContent = state.currentUser ? state.currentUser.name[0].toUpperCase() : 'G';
      if(state.currentUser && state.currentUser.avatarColor) qs('#sideAvatar').style.background = state.currentUser.avatarColor;
      qs('#composeAvatar').textContent = state.currentUser ? state.currentUser.name[0].toUpperCase() : 'U';
      if(state.currentUser && state.currentUser.avatarColor) qs('#composeAvatar').style.background = state.currentUser.avatarColor;
    }

    function timeAgo(ts){ const s = Math.floor((Date.now()-ts)/1000); if(s<60) return s+'s'; if(s<3600) return Math.floor(s/60)+'m'; if(s<86400) return Math.floor(s/3600)+'h'; return Math.floor(s/86400)+'d'; }

    function toggleLike(postId){
      const p = state.posts.find(x=>x.id===postId); if(!p) return;
      const name = state.currentUser ? state.currentUser.name : 'Guest';
      if(!p.likes) p.likes=[];
      const idx = p.likes.indexOf(name);
      if(idx>=0) p.likes.splice(idx,1); else p.likes.push(name);
      save(); renderPosts();
    }

    function addComment(postId, text){ if(!text) return; const p = state.posts.find(x=>x.id===postId); if(!p) return; const name = state.currentUser ? state.currentUser.name : 'Guest'; p.comments = p.comments || []; p.comments.push({name,text}); save(); renderPosts(); }

    function createPost({caption,imageDataUrl}){
      const user = state.currentUser || {name:'Guest', avatarColor:'#7c3aed'};
      const post = { id: uid(), user:{name:user.name, avatarColor:user.avatarColor}, caption, imageDataUrl, likes:[], comments:[], createdAt: Date.now() };
      state.posts.unshift(post); save(); renderPosts();
    }

    // render posts list
    function renderPosts(){
      const container = qs('#posts'); container.innerHTML='';
      for(const p of state.posts){
        const el = document.createElement('article'); el.className='post';
        el.innerHTML = `
          <div class="post-meta">
            <div class="avatar" style="background:${p.user.avatarColor||'#7c3aed'}">${(p.user.name||'U')[0].toUpperCase()}</div>
            <div>
              <div class="name">${escapeHtml(p.user.name||'Unknown')}</div>
              <div class="small">${timeAgo(p.createdAt)}</div>
            </div>
            <div style="flex:1"></div>
            <div class="small">#${p.id.slice(0,6)}</div>
          </div>
          <div class="post-image"><img src="${p.imageDataUrl}" alt="post image" onerror="this.style.opacity=0.65"></div>
          <div class="post-actions">
            <div class="icon likeBtn" data-id="${p.id}" title="Like">❤️</div>
            <div class="icon" title="Comment">💬</div>
            <div style="flex:1"></div>
            <div class="small">${p.likes?.length||0} likes</div>
          </div>
          <div class="caption">${escapeHtml(p.caption || '')}</div>
          <div class="comments">
            ${ (p.comments||[]).map(c=> `<div class="comment"><div class="avatar" style="width:34px;height:34px;border-radius:8px;background:#263447">${c.name[0].toUpperCase()}</div><div class="c-body"><div style="font-weight:700">${escapeHtml(c.name)}</div><div class="small">${escapeHtml(c.text)}</div></div></div>`).join('') }
            <div class="comment-input"><input placeholder="Add a comment..." data-id="${p.id}" class="commentField"><button class="btn" data-post="${p.id}">Send</button></div>
          </div>
        `;
        container.appendChild(el);
      }

      // attach events for like and comment send
      qsa('.likeBtn').forEach(btn=>{ btn.onclick = ()=> toggleLike(btn.dataset.id); });
      qsa('.comment-input button').forEach(b=>{ b.onclick = ()=>{ const id=b.dataset.post; const input = document.querySelector('.commentField[data-id="'+id+'"]'); if(input) addComment(id, input.value.trim()), input.value=''; }});
    }

    function renderAll(){ renderUserArea(); renderProfileSidebar(); renderPosts(); }

    // simple escape
    function escapeHtml(s){ if(!s && s!==0) return ''; return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

    // UI wiring
    qs('#loginBtn').onclick = ()=>{ qs('#loginModal').style.display='flex'; qs('#loginUsername').value=''; }
    qs('#closeLogin').onclick = ()=> qs('#loginModal').style.display='none';
    qs('#doLogin').onclick = ()=>{
      const name = qs('#loginUsername').value.trim(); if(!name){ alert('Please enter a username'); return; }
      const color = qs('#loginColor').value.trim() || '#'+Math.floor(Math.random()*16777215).toString(16);
      state.currentUser = { name, avatarColor: color };
      save(); qs('#loginModal').style.display='none'; renderAll();
    }

    // post creation: handle image file -> dataURL
    let stagedImage = null;
    qs('#imageInput').addEventListener('change', ev => {
      const f = ev.target.files[0]; if(!f) return; const reader = new FileReader(); reader.onload = e=>{ stagedImage = e.target.result; }; reader.readAsDataURL(f);
    });

    qs('#postBtn').onclick = ()=>{
      const cap = qs('#captionInput').value.trim();
      if(!stagedImage){ alert('Please upload an image'); return; }
      createPost({caption:cap,imageDataUrl:stagedImage}); qs('#captionInput').value=''; stagedImage=null; qs('#imageInput').value='';
    }

    // quick comment send by Enter
    document.addEventListener('keydown', e=>{
      if(e.key==='Enter' && e.target.classList && e.target.classList.contains('commentField')){
        const id = e.target.dataset.id; addComment(id, e.target.value.trim()); e.target.value='';
      }
    });

    // initial render
    renderAll();

    // expose for debugging
    window._minigram = {state, save, load};