var CM=(()=>{var qs=Object.create;var vt=Object.defineProperty;var Vs=Object.getOwnPropertyDescriptor;var Gs=Object.getOwnPropertyNames;var Ks=Object.getPrototypeOf,Js=Object.prototype.hasOwnProperty;var Tr=(n,e)=>()=>{try{return e||n((e={exports:{}}).exports,e),e.exports}catch(t){throw e=0,t}},Xs=(n,e)=>{for(var t in e)vt(n,t,{get:e[t],enumerable:!0})},Dr=(n,e,t,r)=>{
if(e&&typeof e=="object"||typeof e=="function")for(let i of Gs(e))!Js.call(n,i)&&i!==t&&vt(n,i,{get:()=>e[i],enumerable:!(r=Vs(e,i))||r.enumerable});return n};var fe=(n,e,t)=>(t=n!=null?qs(Ks(n)):{},Dr(e||!n||!n.__esModule?vt(t,"default",{value:n,enumerable:!0}):t,n)),Qs=n=>Dr(vt({},"__esModule",{value:!0}),n);var Ve=Tr((Oa,Pr)=>{Pr.exports=CMView.state});var Ge=Tr((Na,Or)=>{Or.exports=CMView.view});var Da={};Xs(Da,{Autolink:()=>$s,Compartment:()=>me.Compartment,Decoration:()=>ge.Decoration,EditorState:()=>me.EditorState,EditorView:()=>ge.EditorView,Language:()=>J,
StateEffect:()=>me.StateEffect,StateField:()=>me.StateField,Strikethrough:()=>zs,Table:()=>Us,TaskList:()=>_s,Transaction:()=>me.Transaction,WidgetType:()=>ge.WidgetType,
autocompletion:()=>Yi,defaultKeymap:()=>$i,defineLanguageFacet:()=>Qr,deleteCharBackwardStrict:()=>Ni,ensureSyntaxTree:()=>Zr,history:()=>ui,historyKeymap:()=>gi,
indentLess:()=>_n,indentMore:()=>Ht,indentUnit:()=>Ne,insertTab:()=>_i,keymap:()=>ge.keymap,languageDataProp:()=>Pe,panels:()=>ge.panels,parser:()=>Hs,search:()=>is,
searchKeymap:()=>hs,syntaxTree:()=>ne});var me=fe(Ve(),1),ge=fe(Ge(),1);var b=fe(Ve(),1),be=fe(Ge(),1);var Zs=0,rt=class{constructor(e,t){this.from=e,this.to=t}},C=class{constructor(e={}){this.id=Zs++,this.perNode=!!e.perNode,this.deserialize=e.deserialize||(()=>{
throw new Error("This node type doesn't define a deserialize function")}),this.combine=e.combine||null}add(e){if(this.perNode)throw new RangeError("Can't add pe\
r-node props to node types");return typeof e!="function"&&(e=j.match(e)),t=>{let r=e(t);return r===void 0?null:[this,r]}}};C.closedBy=new C({deserialize:n=>n.split(
" ")});C.openedBy=new C({deserialize:n=>n.split(" ")});C.group=new C({deserialize:n=>n.split(" ")});C.isolate=new C({deserialize:n=>{if(n&&n!="rtl"&&n!="ltr"&&n!=
"auto")throw new RangeError("Invalid value for isolate: "+n);return n||"auto"}});C.contextHash=new C({perNode:!0});C.lookAhead=new C({perNode:!0});C.mounted=new C(
{perNode:!0});var Ee=class{constructor(e,t,r,i=!1){this.tree=e,this.overlay=t,this.parser=r,this.bracketed=i}static get(e){return e&&e.props&&e.props[C.mounted.
id]}},Ys=Object.create(null),j=class n{constructor(e,t,r,i=0){this.name=e,this.props=t,this.id=r,this.flags=i}static define(e){let t=e.props&&e.props.length?Object.
create(null):Ys,r=(e.top?1:0)|(e.skipped?2:0)|(e.error?4:0)|(e.name==null?8:0),i=new n(e.name||"",t,e.id,r);if(e.props){for(let s of e.props)if(Array.isArray(s)||
(s=s(i)),s){if(s[0].perNode)throw new RangeError("Can't store a per-node prop on a node type");t[s[0].id]=s[1]}}return i}prop(e){return this.props[e.id]}get isTop(){
return(this.flags&1)>0}get isSkipped(){return(this.flags&2)>0}get isError(){return(this.flags&4)>0}get isAnonymous(){return(this.flags&8)>0}is(e){if(typeof e=="\
string"){if(this.name==e)return!0;let t=this.prop(C.group);return t?t.indexOf(e)>-1:!1}return this.id==e}static match(e){let t=Object.create(null);for(let r in e)
for(let i of r.split(" "))t[i]=e[r];return r=>{for(let i=r.prop(C.group),s=-1;s<(i?i.length:0);s++){let o=t[s<0?r.name:i[s]];if(o)return o}}}};j.none=new j("",Object.
create(null),0,8);var Ke=class n{constructor(e){this.types=e;for(let t=0;t<e.length;t++)if(e[t].id!=t)throw new RangeError("Node type ids should correspond to a\
rray positions when creating a node set")}extend(...e){let t=[];for(let r of this.types){let i=null;for(let s of e){let o=s(r);if(o){i||(i=Object.assign({},r.props));
let l=o[1],a=o[0];a.combine&&a.id in i&&(l=a.combine(i[a.id],l)),i[a.id]=l}}t.push(i?new j(r.name,i,r.id,r.flags):r)}return new n(t)}},At=new WeakMap,Nr=new WeakMap,
N;(function(n){n[n.ExcludeBuffers=1]="ExcludeBuffers",n[n.IncludeAnonymous=2]="IncludeAnonymous",n[n.IgnoreMounts=4]="IgnoreMounts",n[n.IgnoreOverlays=8]="Ignor\
eOverlays",n[n.EnterBracketed=16]="EnterBracketed"})(N||(N={}));var E=class n{constructor(e,t,r,i,s){if(this.type=e,this.children=t,this.positions=r,this.length=
i,this.props=null,s&&s.length){this.props=Object.create(null);for(let[o,l]of s)this.props[typeof o=="number"?o:o.id]=l}}toString(){let e=Ee.get(this);if(e&&!e.overlay)
return e.tree.toString();let t="";for(let r of this.children){let i=r.toString();i&&(t&&(t+=","),t+=i)}return this.type.name?(/\W/.test(this.type.name)&&!this.type.
isError?JSON.stringify(this.type.name):this.type.name)+(t.length?"("+t+")":""):t}cursor(e=0){return new ot(this.topNode,e)}cursorAt(e,t=0,r=0){let i=At.get(this)||
this.topNode,s=new ot(i);return s.moveTo(e,t),At.set(this,s._tree),s}get topNode(){return new ce(this,0,0,null)}resolve(e,t=0){let r=it(At.get(this)||this.topNode,
e,t,!1);return At.set(this,r),r}resolveInner(e,t=0){let r=it(Nr.get(this)||this.topNode,e,t,!0);return Nr.set(this,r),r}resolveStack(e,t=0){return eo(this,e,t)}iterate(e){
let{enter:t,leave:r,from:i=0,to:s=this.length}=e,o=e.mode||0,l=(o&N.IncludeAnonymous)>0;for(let a=this.cursor(o|N.IncludeAnonymous);;){let f=!1;if(a.from<=s&&a.
to>=i&&(!l&&a.type.isAnonymous||t(a)!==!1)){if(a.firstChild())continue;f=!0}for(;f&&r&&(l||!a.type.isAnonymous)&&r(a),!a.nextSibling();){if(!a.parent())return;f=
!0}}}prop(e){return e.perNode?this.props?this.props[e.id]:void 0:this.type.prop(e)}get propValues(){let e=[];if(this.props)for(let t in this.props)e.push([+t,this.
props[t]]);return e}balance(e={}){return this.children.length<=8?this:kn(j.none,this.children,this.positions,0,this.children.length,0,this.length,(t,r,i)=>new n(
this.type,t,r,i,this.propValues),e.makeTree||((t,r,i)=>new n(j.none,t,r,i)))}static build(e){return to(e)}};E.empty=new E(j.none,[],[],0);var cn=class n{constructor(e,t){
this.buffer=e,this.index=t}get id(){return this.buffer[this.index-4]}get start(){return this.buffer[this.index-3]}get end(){return this.buffer[this.index-2]}get size(){
return this.buffer[this.index-1]}get pos(){return this.index}next(){this.index-=4}fork(){return new n(this.buffer,this.index)}},ve=class n{constructor(e,t,r){this.
buffer=e,this.length=t,this.set=r}get type(){return j.none}toString(){let e=[];for(let t=0;t<this.buffer.length;)e.push(this.childString(t)),t=this.buffer[t+3];
return e.join(",")}childString(e){let t=this.buffer[e],r=this.buffer[e+3],i=this.set.types[t],s=i.name;if(/\W/.test(s)&&!i.isError&&(s=JSON.stringify(s)),e+=4,r==
e)return s;let o=[];for(;e<r;)o.push(this.childString(e)),e=this.buffer[e+3];return s+"("+o.join(",")+")"}findChild(e,t,r,i,s){let{buffer:o}=this,l=-1;for(let a=e;a!=
t&&!(Hr(s,i,o[a+1],o[a+2])&&(l=a,r>0));a=o[a+3]);return l}slice(e,t,r){let i=this.buffer,s=new Uint16Array(t-e),o=0;for(let l=e,a=0;l<t;){s[a++]=i[l++],s[a++]=i[l++]-
r;let f=s[a++]=i[l++]-r;s[a++]=i[l++]-e,o=Math.max(o,f)}return new n(s,o,this.set)}};function Hr(n,e,t,r){switch(n){case-2:return t<e;case-1:return r>=e&&t<e;case 0:
return t<e&&r>e;case 1:return t<=e&&r>e;case 2:return r>e;case 4:return!0}}function it(n,e,t,r){for(var i;n.from==n.to||(t<1?n.from>=e:n.from>e)||(t>-1?n.to<=e:
n.to<e);){let o=!r&&n instanceof ce&&n.index<0?null:n.parent;if(!o)return n;n=o}let s=r?0:N.IgnoreOverlays;if(r)for(let o=n,l=o.parent;l;o=l,l=o.parent)o instanceof
ce&&o.index<0&&((i=l.enter(e,t,s))===null||i===void 0?void 0:i.from)!=o.from&&(n=l);for(;;){let o=n.enter(e,t,s);if(!o)return n;n=o}}var Mt=class{cursor(e=0){return new ot(
this,e)}getChild(e,t=null,r=null){let i=Rr(this,e,t,r);return i.length?i[0]:null}getChildren(e,t=null,r=null){return Rr(this,e,t,r)}resolve(e,t=0){return it(this,
e,t,!1)}resolveInner(e,t=0){return it(this,e,t,!0)}matchContext(e){return un(this.parent,e)}enterUnfinishedNodesBefore(e){let t=this.childBefore(e),r=this;for(;t;){
let i=t.lastChild;if(!i||i.to!=t.to)break;i.type.isError&&i.from==i.to?(r=t,t=i.prevSibling):t=i}return r}get node(){return this}get next(){return this.parent}},
ce=class n extends Mt{constructor(e,t,r,i){super(),this._tree=e,this.from=t,this.index=r,this._parent=i}get type(){return this._tree.type}get name(){return this.
_tree.type.name}get to(){return this.from+this._tree.length}nextChild(e,t,r,i,s=0){for(let o=this;;){for(let{children:l,positions:a}=o._tree,f=t>0?l.length:-1;e!=
f;e+=t){let h=l[e],c=a[e]+o.from,u;if(!(!(s&N.EnterBracketed&&h instanceof E&&(u=Ee.get(h))&&!u.overlay&&u.bracketed&&r>=c&&r<=c+h.length)&&!Hr(i,r,c,c+h.length))){
if(h instanceof ve){if(s&N.ExcludeBuffers)continue;let p=h.findChild(0,h.buffer.length,t,r-c,i);if(p>-1)return new st(new dn(o,h,e,c),null,p)}else if(s&N.IncludeAnonymous||
!h.type.isAnonymous||gn(h)){let p;if(!(s&N.IgnoreMounts)&&(p=Ee.get(h))&&!p.overlay)return new n(p.tree,c,e,o);let m=new n(h,c,e,o);return s&N.IncludeAnonymous||
!m.type.isAnonymous?m:m.nextChild(t<0?h.children.length-1:0,t,r,i,s)}}}if(s&N.IncludeAnonymous||!o.type.isAnonymous||(o.index>=0?e=o.index+t:e=t<0?-1:o._parent.
_tree.children.length,o=o._parent,!o))return null}}get firstChild(){return this.nextChild(0,1,0,4)}get lastChild(){return this.nextChild(this._tree.children.length-
1,-1,0,4)}childAfter(e){return this.nextChild(0,1,e,2)}childBefore(e){return this.nextChild(this._tree.children.length-1,-1,e,-2)}prop(e){return this._tree.prop(
e)}enter(e,t,r=0){let i;if(!(r&N.IgnoreOverlays)&&(i=Ee.get(this._tree))&&i.overlay){let s=e-this.from,o=r&N.EnterBracketed&&i.bracketed;for(let{from:l,to:a}of i.
overlay)if((t>0||o?l<=s:l<s)&&(t<0||o?a>=s:a>s))return new n(i.tree,i.overlay[0].from+this.from,-1,this)}return this.nextChild(0,1,e,t,r)}nextSignificantParent(){
let e=this;for(;e.type.isAnonymous&&e._parent;)e=e._parent;return e}get parent(){return this._parent?this._parent.nextSignificantParent():null}get nextSibling(){
return this._parent&&this.index>=0?this._parent.nextChild(this.index+1,1,0,4):null}get prevSibling(){return this._parent&&this.index>=0?this._parent.nextChild(this.
index-1,-1,0,4):null}get tree(){return this._tree}toTree(){return this._tree}toString(){return this._tree.toString()}};function Rr(n,e,t,r){let i=n.cursor(),s=[];
if(!i.firstChild())return s;if(t!=null){for(let o=!1;!o;)if(o=i.type.is(t),!i.nextSibling())return s}for(;;){if(r!=null&&i.type.is(r))return s;if(i.type.is(e)&&
s.push(i.node),!i.nextSibling())return r==null?s:[]}}function un(n,e,t=e.length-1){for(let r=n;t>=0;r=r.parent){if(!r)return!1;if(!r.type.isAnonymous){if(e[t]&&
e[t]!=r.name)return!1;t--}}return!0}var dn=class{constructor(e,t,r,i){this.parent=e,this.buffer=t,this.index=r,this.start=i}},st=class n extends Mt{get name(){return this.
type.name}get from(){return this.context.start+this.context.buffer.buffer[this.index+1]}get to(){return this.context.start+this.context.buffer.buffer[this.index+
2]}constructor(e,t,r){super(),this.context=e,this._parent=t,this.index=r,this.type=e.buffer.set.types[e.buffer.buffer[r]]}child(e,t,r){let{buffer:i}=this.context,
s=i.findChild(this.index+4,i.buffer[this.index+3],e,t-this.context.start,r);return s<0?null:new n(this.context,this,s)}get firstChild(){return this.child(1,0,4)}get lastChild(){
return this.child(-1,0,4)}childAfter(e){return this.child(1,e,2)}childBefore(e){return this.child(-1,e,-2)}prop(e){return this.type.prop(e)}enter(e,t,r=0){if(r&
N.ExcludeBuffers)return null;let{buffer:i}=this.context,s=i.findChild(this.index+4,i.buffer[this.index+3],t>0?1:-1,e-this.context.start,t);return s<0?null:new n(
this.context,this,s)}get parent(){return this._parent||this.context.parent.nextSignificantParent()}externalSibling(e){return this._parent?null:this.context.parent.
nextChild(this.context.index+e,e,0,4)}get nextSibling(){let{buffer:e}=this.context,t=e.buffer[this.index+3];return t<(this._parent?e.buffer[this._parent.index+3]:
e.buffer.length)?new n(this.context,this._parent,t):this.externalSibling(1)}get prevSibling(){let{buffer:e}=this.context,t=this._parent?this._parent.index+4:0;return this.
index==t?this.externalSibling(-1):new n(this.context,this._parent,e.findChild(t,this.index,-1,0,4))}get tree(){return null}toTree(){let e=[],t=[],{buffer:r}=this.
context,i=this.index+4,s=r.buffer[this.index+3];if(s>i){let o=r.buffer[this.index+1];e.push(r.slice(i,s,o)),t.push(0)}return new E(this.type,e,t,this.to-this.from)}toString(){
return this.context.buffer.childString(this.index)}};function zr(n){if(!n.length)return null;let e=0,t=n[0];for(let s=1;s<n.length;s++){let o=n[s];(o.from>t.from||
o.to<t.to)&&(t=o,e=s)}let r=t instanceof ce&&t.index<0?null:t.parent,i=n.slice();return r?i[e]=r:i.splice(e,1),new pn(i,t)}var pn=class{constructor(e,t){this.heads=
e,this.node=t}get next(){return zr(this.heads)}};function eo(n,e,t){let r=n.resolveInner(e,t),i=null;for(let s=r instanceof ce?r:r.context.parent;s;s=s.parent)if(s.
index<0){let o=s.parent;(i||(i=[r])).push(o.resolve(e,t)),s=o}else{let o=Ee.get(s.tree);if(o&&o.overlay&&o.overlay[0].from<=e&&o.overlay[o.overlay.length-1].to>=
e){let l=new ce(o.tree,o.overlay[0].from+s.from,-1,s);(i||(i=[r])).push(it(l,e,t,!1))}}return i?zr(i):r}var ot=class{get name(){return this.type.name}constructor(e,t=0){
if(this.buffer=null,this.stack=[],this.index=0,this.bufferNode=null,this.mode=t&~N.EnterBracketed,e instanceof ce)this.yieldNode(e);else{this._tree=e.context.parent,
this.buffer=e.context;for(let r=e._parent;r;r=r._parent)this.stack.unshift(r.index);this.bufferNode=e,this.yieldBuf(e.index)}}yieldNode(e){return e?(this._tree=
e,this.type=e.type,this.from=e.from,this.to=e.to,!0):!1}yieldBuf(e,t){this.index=e;let{start:r,buffer:i}=this.buffer;return this.type=t||i.set.types[i.buffer[e]],
this.from=r+i.buffer[e+1],this.to=r+i.buffer[e+2],!0}yield(e){return e?e instanceof ce?(this.buffer=null,this.yieldNode(e)):(this.buffer=e.context,this.yieldBuf(
e.index,e.type)):!1}toString(){return this.buffer?this.buffer.buffer.childString(this.index):this._tree.toString()}enterChild(e,t,r){if(!this.buffer)return this.
yield(this._tree.nextChild(e<0?this._tree._tree.children.length-1:0,e,t,r,this.mode));let{buffer:i}=this.buffer,s=i.findChild(this.index+4,i.buffer[this.index+3],
e,t-this.buffer.start,r);return s<0?!1:(this.stack.push(this.index),this.yieldBuf(s))}firstChild(){return this.enterChild(1,0,4)}lastChild(){return this.enterChild(
-1,0,4)}childAfter(e){return this.enterChild(1,e,2)}childBefore(e){return this.enterChild(-1,e,-2)}enter(e,t,r=this.mode){return this.buffer?r&N.ExcludeBuffers?
!1:this.enterChild(1,e,t):this.yield(this._tree.enter(e,t,r))}parent(){if(!this.buffer)return this.yieldNode(this.mode&N.IncludeAnonymous?this._tree._parent:this.
_tree.parent);if(this.stack.length)return this.yieldBuf(this.stack.pop());let e=this.mode&N.IncludeAnonymous?this.buffer.parent:this.buffer.parent.nextSignificantParent();
return this.buffer=null,this.yieldNode(e)}sibling(e){if(!this.buffer)return this._tree._parent?this.yield(this._tree.index<0?null:this._tree._parent.nextChild(this.
_tree.index+e,e,0,4,this.mode)):!1;let{buffer:t}=this.buffer,r=this.stack.length-1;if(e<0){let i=r<0?0:this.stack[r]+4;if(this.index!=i)return this.yieldBuf(t.findChild(
i,this.index,-1,0,4))}else{let i=t.buffer[this.index+3];if(i<(r<0?t.buffer.length:t.buffer[this.stack[r]+3]))return this.yieldBuf(i)}return r<0?this.yield(this.
buffer.parent.nextChild(this.buffer.index+e,e,0,4,this.mode)):!1}nextSibling(){return this.sibling(1)}prevSibling(){return this.sibling(-1)}atLastNode(e){let t,
r,{buffer:i}=this;if(i){if(e>0){if(this.index<i.buffer.buffer.length)return!1}else for(let s=0;s<this.index;s++)if(i.buffer.buffer[s+3]<this.index)return!1;({index:t,
parent:r}=i)}else({index:t,_parent:r}=this._tree);for(;r;{index:t,_parent:r}=r)if(t>-1)for(let s=t+e,o=e<0?-1:r._tree.children.length;s!=o;s+=e){let l=r._tree.children[s];
if(this.mode&N.IncludeAnonymous||l instanceof ve||!l.type.isAnonymous||gn(l))return!1}return!0}move(e,t){if(t&&this.enterChild(e,0,4))return!0;for(;;){if(this.sibling(
e))return!0;if(this.atLastNode(e)||!this.parent())return!1}}next(e=!0){return this.move(1,e)}prev(e=!0){return this.move(-1,e)}moveTo(e,t=0){for(;(this.from==this.
to||(t<1?this.from>=e:this.from>e)||(t>-1?this.to<=e:this.to<e))&&this.parent(););for(;this.enterChild(1,e,t););return this}get node(){if(!this.buffer)return this.
_tree;let e=this.bufferNode,t=null,r=0;if(e&&e.context==this.buffer)e:for(let i=this.index,s=this.stack.length;s>=0;){for(let o=e;o;o=o._parent)if(o.index==i){if(i==
this.index)return o;t=o,r=s+1;break e}i=this.stack[--s]}for(let i=r;i<this.stack.length;i++)t=new st(this.buffer,t,this.stack[i]);return this.bufferNode=new st(
this.buffer,t,this.index)}get tree(){return this.buffer?null:this._tree._tree}iterate(e,t){for(let r=0;;){let i=!1;if(this.type.isAnonymous||e(this)!==!1){if(this.
firstChild()){r++;continue}this.type.isAnonymous||(i=!0)}for(;;){if(i&&t&&t(this),i=this.type.isAnonymous,!r)return;if(this.nextSibling())break;this.parent(),r--,
i=!0}}}matchContext(e){if(!this.buffer)return un(this.node.parent,e);let{buffer:t}=this.buffer,{types:r}=t.set;for(let i=e.length-1,s=this.stack.length-1;i>=0;s--){
if(s<0)return un(this._tree,e,i);let o=r[t.buffer[this.stack[s]]];if(!o.isAnonymous){if(e[i]&&e[i]!=o.name)return!1;i--}}return!0}};function gn(n){return n.children.
some(e=>e instanceof ve||!e.type.isAnonymous||gn(e))}function to(n){var e;let{buffer:t,nodeSet:r,maxBufferLength:i=1024,reused:s=[],minRepeatType:o=r.types.length}=n,
l=Array.isArray(t)?new cn(t,t.length):t,a=r.types,f=0,h=0;function c(v,M,x,H,D,z){let{id:B,start:w,end:F,size:O}=l;if(O<0)if(l.next(),O==-1){let we=s[B];x.push(
we),H.push(w-v);return}else if(O==-3){f=B;return}else if(O==-4){h=B;return}else throw new RangeError(`Unrecognized record size: ${O}`);let W=a[B],Se,ke,Ir=w-v;if(F-
w<=i&&(ke=V(l.pos-M,D))){let we=new Uint16Array(ke.size-ke.skip),fn=l.pos-ke.size,je=we.length;for(;l.pos>fn;)je=P(ke.start,we,je);Se=new ve(we,F-ke.start,r),Ir=
ke.start-v}else{let we=h,fn=f,je=l.pos-O;l.next();let ee=[],Ce=[],he=B>=o?B:-1,ye=0,qe=F,nt=we;for(;l.pos>je;)he>=0&&l.id==he&&l.size>=0?(l.end<=qe-i&&(m(ee,Ce,
w,ye,l.end,qe,he,nt,f),ye=ee.length,qe=l.end,nt=h),l.next()):z>2500?u(w,je,ee,Ce):(he>=0&&l.size==-1&&s[l.id].type==r.types[he]&&(ye<ee.length&&m(ee,Ce,w,ye,l.end,
qe,he,nt,f),ye=ee.length+1,qe=l.start,nt=h),c(w,je,ee,Ce,he,z+1));if(he>=0&&ye>0&&ye<ee.length&&m(ee,Ce,w,ye,w,qe,he,nt,f),ee.reverse(),Ce.reverse(),he>-1&&ye>0){
let Er=p(W);Se=kn(W,ee,Ce,0,ee.length,0,F-w,Er,Er)}else Se=y(W,ee,Ce,F-w,we-F,fn)}x.push(Se),H.push(Ir)}function u(v,M,x,H){let D=[],z=0,B=-1;for(;l.pos>M;){let{
id:w,start:F,end:O,size:W}=l;if(W>4)l.next();else{if(B>-1&&F<B)break;B<0&&(B=O-i),D.push(w,F,O),z++,l.next()}}if(z){let w=new Uint16Array(z*4),F=D[D.length-2];for(let O=D.
length-3,W=0;O>=0;O-=3)w[W++]=D[O],w[W++]=D[O+1]-F,w[W++]=D[O+2]-F,w[W++]=W;x.push(new ve(w,D[2]-F,r)),H.push(F-v)}}function p(v){return(M,x,H)=>{var D;let z=0,
B=M.length-1,w,F;if(B>=0&&(w=M[B])instanceof E){if(!B&&w.type==v&&w.length==H)return w;(F=w.prop(C.lookAhead))&&(z=x[B]+w.length+F-H)}let O=0;for(let W=0;W<M.length;W++)
if(M[W]instanceof E){O=(D=M[W].prop(C.contextHash))!==null&&D!==void 0?D:0;break}return y(v,M,x,H,z,O)}}function m(v,M,x,H,D,z,B,w,F){let O=[],W=[];for(;v.length>
H;)O.push(v.pop()),W.push(M.pop()+x-D);v.push(y(r.types[B],O,W,z-D,w-z,F)),M.push(D-x)}function y(v,M,x,H,D,z,B){if(z){let w=[C.contextHash,z];B=B?[w].concat(B):
[w]}if(D>25){let w=[C.lookAhead,D];B=B?[w].concat(B):[w]}return new E(v,M,x,H,B)}function V(v,M){let x=l.fork(),H=0,D=0,z=0,B=x.end-i,w={size:0,start:0,skip:0};
e:for(let F=x.pos-v;x.pos>F;){let O=x.size;if(x.id==M&&O>=0){w.size=H,w.start=D,w.skip=z,z+=4,H+=4,x.next();continue}let W=x.pos-O;if(O<0||W<F||x.start<B)break;
let Se=x.id>=o?4:0,ke=x.start;for(x.next();x.pos>W;){if(x.size<0)if(x.size==-3||x.size==-4)Se+=4;else break e;else x.id>=o&&(Se+=4);x.next()}D=ke,H+=O,z+=Se}return(M<
0||H==v)&&(w.size=H,w.start=D,w.skip=z),w.size>4?w:void 0}function P(v,M,x){let{id:H,start:D,end:z,size:B}=l;if(l.next(),B>=0&&H<o){let w=x;if(B>4){let F=l.pos-
(B-4);for(;l.pos>F;)x=P(v,M,x)}M[--x]=w,M[--x]=z-v,M[--x]=D-v,M[--x]=H}else B==-3?f=H:B==-4&&(h=H);return x}let L=[],T=[];for(;l.pos>0;)c(n.start||0,n.bufferStart||
0,L,T,-1,0);let _=(e=n.length)!==null&&e!==void 0?e:L.length?T[0]+L[0].length:0;return new E(a[n.topID],L.reverse(),T.reverse(),_)}var Fr=new WeakMap;function Lt(n,e){
if(!n.isAnonymous||e instanceof ve||e.type!=n)return 1;let t=Fr.get(e);if(t==null){t=1;for(let r of e.children){if(r.type!=n||!(r instanceof E)){t=1;break}t+=Lt(
n,r)}Fr.set(e,t)}return t}function kn(n,e,t,r,i,s,o,l,a){let f=0;for(let m=r;m<i;m++)f+=Lt(n,e[m]);let h=Math.ceil(f*1.5/8),c=[],u=[];function p(m,y,V,P,L){for(let T=V;T<
P;){let _=T,v=y[T],M=Lt(n,m[T]);for(T++;T<P;T++){let x=Lt(n,m[T]);if(M+x>=h)break;M+=x}if(T==_+1){if(M>h){let x=m[_];p(x.children,x.positions,0,x.children.length,
y[_]+L);continue}c.push(m[_])}else{let x=y[T-1]+m[T-1].length-v;c.push(kn(n,m,y,_,T,v,x,null,a))}u.push(v+L-s)}}return p(e,t,r,i,0),(l||a)(c,u,o)}var Te=class n{constructor(e,t,r,i,s=!1,o=!1){this.from=e,this.to=t,this.tree=r,this.offset=i,this.open=(s?1:0)|(o?2:0)}get openStart(){return(this.open&1)>0}get openEnd(){
return(this.open&2)>0}static addTree(e,t=[],r=!1){let i=[new n(0,e.length,e,0,!1,r)];for(let s of t)s.to>e.length&&i.push(s);return i}static applyChanges(e,t,r=128){
if(!t.length)return e;let i=[],s=1,o=e.length?e[0]:null;for(let l=0,a=0,f=0;;l++){let h=l<t.length?t[l]:null,c=h?h.fromA:1e9;if(c-a>=r)for(;o&&o.from<c;){let u=o;
if(a>=u.from||c<=u.to||f){let p=Math.max(u.from,a)-f,m=Math.min(u.to,c)-f;u=p>=m?null:new n(p,m,u.tree,u.offset+f,u.openStart||l>0,u.openEnd||!!h)}if(u&&i.push(
u),o.to>c)break;o=s<e.length?e[s++]:null}if(!h)break;a=h.toA,f=h.toA-h.toB}return i}},Je=class{startParse(e,t,r){return typeof e=="string"&&(e=new mn(e)),r=r?r.
length?r.map(i=>new rt(i.from,i.to)):[new rt(0,0)]:[new rt(0,e.length)],this.createParse(e,t||[],r)}parse(e,t,r){let i=this.startParse(e,t,r);for(;;){let s=i.advance();
if(s)return s}}},mn=class{constructor(e){this.string=e}get length(){return this.string.length}chunk(e){return this.string.slice(e)}get lineChunks(){return!1}read(e,t){
return this.string.slice(e,t)}};var Ra=new C({perNode:!0});var $=fe(Ve(),1),G=fe(Ge(),1);var no=0,te=class n{constructor(e,t,r,i){this.name=e,this.set=t,this.base=r,this.modified=i,this.id=no++}toString(){let{name:e}=this;for(let t of this.modified)
t.name&&(e=`${t.name}(${e})`);return e}static define(e,t){let r=typeof e=="string"?e:"?";if(e instanceof n&&(t=e),t?.base)throw new Error("Can not derive from a\
 modified tag");let i=new n(r,[],null,[]);if(i.set.push(i),t)for(let s of t.set)i.set.push(s);return i}static defineModifier(e){let t=new Tt(e);return r=>r.modified.
indexOf(t)>-1?r:Tt.get(r.base||r,r.modified.concat(t).sort((i,s)=>i.id-s.id))}},ro=0,Tt=class n{constructor(e){this.name=e,this.instances=[],this.id=ro++}static get(e,t){
if(!t.length)return e;let r=t[0].instances.find(l=>l.base==e&&io(t,l.modified));if(r)return r;let i=[],s=new te(e.name,i,e,t);for(let l of t)l.instances.push(s);
let o=so(t);for(let l of e.set)if(!l.modified.length)for(let a of o)i.push(n.get(l,a));return s}};function io(n,e){return n.length==e.length&&n.every((t,r)=>t==
e[r])}function so(n){let e=[[]];for(let t=0;t<n.length;t++)for(let r=0,i=e.length;r<i;r++)e.push(e[r].concat(n[t]));return e.sort((t,r)=>r.length-t.length)}function at(n){
let e=Object.create(null);for(let t in n){let r=n[t];Array.isArray(r)||(r=[r]);for(let i of t.split(" "))if(i){let s=[],o=2,l=i;for(let c=0;;){if(l=="..."&&c>0&&
c+3==i.length){o=1;break}let u=/^"(?:[^"\\]|\\.)*?"|[^\/!]+/.exec(l);if(!u)throw new RangeError("Invalid path: "+i);if(s.push(u[0]=="*"?"":u[0][0]=='"'?JSON.parse(
u[0]):u[0]),c+=u[0].length,c==i.length)break;let p=i[c++];if(c==i.length&&p=="!"){o=0;break}if(p!="/")throw new RangeError("Invalid path: "+i);l=i.slice(c)}let a=s.
length-1,f=s[a];if(!f)throw new RangeError("Invalid path: "+i);let h=new Xe(r,o,a>0?s.slice(0,a):null);e[f]=h.sort(e[f])}}return oo.add(e)}var oo=new C({combine(n,e){
let t,r,i;for(;n||e;){if(!n||e&&n.depth<=e.depth?(i=e,e=e.next):(i=n,n=n.next),t&&t.mode==i.mode&&!i.context&&!t.context)continue;let s=new Xe(i.tags,i.mode,i.context);
t?t.next=s:r=s,t=s}return r}}),Xe=class{constructor(e,t,r,i){this.tags=e,this.mode=t,this.context=r,this.next=i}get opaque(){return this.mode==0}get inherit(){return this.
mode==1}sort(e){return!e||e.depth<this.depth?(this.next=e,this):(e.next=this.sort(e.next),e)}get depth(){return this.context?this.context.length:0}};Xe.empty=new Xe(
[],2,null);function xn(n,e){let t=Object.create(null);for(let s of n)if(!Array.isArray(s.tag))t[s.tag.id]=s.class;else for(let o of s.tag)t[o.id]=s.class;let{scope:r,
all:i=null}=e||{};return{style:s=>{let o=i;for(let l of s)for(let a of l.set){let f=t[a.id];if(f){o=o?o+" "+f:f;break}}return o},scope:r}}var k=te.define,Bt=k(),Ae=k(),Wr=k(Ae),Ur=k(Ae),Le=k(),It=k(Le),yn=k(Le),pe=k(),De=k(pe),ue=k(),de=k(),bn=k(),lt=k(bn),Et=k(),d={comment:Bt,lineComment:k(Bt),blockComment:k(
Bt),docComment:k(Bt),name:Ae,variableName:k(Ae),typeName:Wr,tagName:k(Wr),propertyName:Ur,attributeName:k(Ur),className:k(Ae),labelName:k(Ae),namespace:k(Ae),macroName:k(
Ae),literal:Le,string:It,docString:k(It),character:k(It),attributeValue:k(It),number:yn,integer:k(yn),float:k(yn),bool:k(Le),regexp:k(Le),escape:k(Le),color:k(Le),
url:k(Le),keyword:ue,self:k(ue),null:k(ue),atom:k(ue),unit:k(ue),modifier:k(ue),operatorKeyword:k(ue),controlKeyword:k(ue),definitionKeyword:k(ue),moduleKeyword:k(
ue),operator:de,derefOperator:k(de),arithmeticOperator:k(de),logicOperator:k(de),bitwiseOperator:k(de),compareOperator:k(de),updateOperator:k(de),definitionOperator:k(
de),typeOperator:k(de),controlOperator:k(de),punctuation:bn,separator:k(bn),bracket:lt,angleBracket:k(lt),squareBracket:k(lt),paren:k(lt),brace:k(lt),content:pe,
heading:De,heading1:k(De),heading2:k(De),heading3:k(De),heading4:k(De),heading5:k(De),heading6:k(De),contentSeparator:k(pe),list:k(pe),quote:k(pe),emphasis:k(pe),
strong:k(pe),link:k(pe),monospace:k(pe),strikethrough:k(pe),inserted:k(),deleted:k(),changed:k(),invalid:k(),meta:Et,documentMeta:k(Et),annotation:k(Et),processingInstruction:k(
Et),definition:te.defineModifier("definition"),constant:te.defineModifier("constant"),function:te.defineModifier("function"),standard:te.defineModifier("standar\
d"),local:te.defineModifier("local"),special:te.defineModifier("special")};for(let n in d){let e=d[n];e instanceof te&&(e.name=n)}var za=xn([{tag:d.link,class:"\
tok-link"},{tag:d.heading,class:"tok-heading"},{tag:d.emphasis,class:"tok-emphasis"},{tag:d.strong,class:"tok-strong"},{tag:d.keyword,class:"tok-keyword"},{tag:d.
atom,class:"tok-atom"},{tag:d.bool,class:"tok-bool"},{tag:d.url,class:"tok-url"},{tag:d.labelName,class:"tok-labelName"},{tag:d.inserted,class:"tok-inserted"},{
tag:d.deleted,class:"tok-deleted"},{tag:d.literal,class:"tok-literal"},{tag:d.string,class:"tok-string"},{tag:d.number,class:"tok-number"},{tag:[d.regexp,d.escape,
d.special(d.string)],class:"tok-string2"},{tag:d.variableName,class:"tok-variableName"},{tag:d.local(d.variableName),class:"tok-variableName tok-local"},{tag:d.
definition(d.variableName),class:"tok-variableName tok-definition"},{tag:d.special(d.variableName),class:"tok-variableName2"},{tag:d.definition(d.propertyName),
class:"tok-propertyName tok-definition"},{tag:d.typeName,class:"tok-typeName"},{tag:d.namespace,class:"tok-namespace"},{tag:d.className,class:"tok-className"},{
tag:d.macroName,class:"tok-macroName"},{tag:d.propertyName,class:"tok-propertyName"},{tag:d.operator,class:"tok-operator"},{tag:d.comment,class:"tok-comment"},{
tag:d.meta,class:"tok-meta"},{tag:d.invalid,class:"tok-invalid"},{tag:d.punctuation,class:"tok-punctuation"}]);var _r=typeof Symbol>"u"?"__ͼ":Symbol.for("ͼ"),Sn=typeof Symbol>"u"?"__styleSet"+Math.floor(Math.random()*1e8):Symbol("styleSet"),$r=typeof globalThis<"u"?globalThis:
typeof window<"u"?window:{},ht=class{constructor(e,t){this.rules=[];let{finish:r}=t||{};function i(s,o,l,a){let f=[],h=/^@(\w+)\b/.exec(s[0]),c=h&&h[1]=="keyfra\
mes";if(h&&o==null)return l.push(s[0]+";");for(let u in o){let p=o[u];if(/&/.test(u))i(u.split(/,\s*/).map(m=>s.map(y=>m.replace(/&/,y))).reduce((m,y)=>m.concat(
y)),p,l);else if(p&&typeof p=="object"){if(!h)throw new RangeError("The value of a property ("+u+") should be a primitive value.");i(jr(u),p,f,c)}else p!=null&&
(/^--/.test(u)||(u=u.replace(/_.*/,"").replace(/[A-Z]/g,m=>"-"+m.toLowerCase())),f.push(u+": "+p+";"))}(f.length||c)&&l.push((r&&!h&&!a?s.map(r):s).join(", ")+"\
 {"+f.join(" ")+"}")}for(let s in e)i(jr(s),e[s],this.rules)}getRules(){return this.rules.join(`
`)}static newName(){let e=$r[_r]||1;return $r[_r]=e+1,"ͼ"+e.toString(36)}static mount(e,t,r){let i=e[Sn],s=r&&r.nonce;i?s&&i.setNonce(s):i=new wn(e,s),i.mount(
Array.isArray(t)?t:[t],e)}};function jr(n){if(/^@/.test(n))return[n];let e=[],t=0,r=null,i=0,s=0;for(let o=0;o<n.length;o++){let l=n[o];l=="\\"?o++:l=='"'||l=="\
'"?l==r?r=!1:r||(r=l):(l=="["||l=="(")&&!r?t++:(l=="]"||l==")")&&!r?t--:l==","&&!t&&!r&&(e.push(n.slice(s,i)),s=o+1),/\S/.test(l)?i=o+1:o==s&&s++}return e.push(
n.slice(s,i)),e}var qr=new Map,wn=class{constructor(e,t){let r=e.ownerDocument||e,i=r.defaultView;if(!e.head&&e.adoptedStyleSheets&&i.CSSStyleSheet){let s=qr.get(
r);if(s)return e[Sn]=s;this.sheet=new i.CSSStyleSheet,qr.set(r,this)}else this.styleTag=r.createElement("style"),t&&this.styleTag.setAttribute("nonce",t);this.modules=
[],e[Sn]=this}mount(e,t){let r=this.sheet,i=0,s=0,o=!1;for(let l=0;l<e.length;l++){let a=e[l],f=this.modules.indexOf(a);if(f<s&&f>-1&&(this.modules.splice(f,1),
o=!0,s--,f=-1),f==-1){if(this.modules.splice(s++,0,a),o=!0,r)for(let h=0;h<a.rules.length;h++)r.insertRule(a.rules[h],i++)}else{for(;s<f;)i+=this.modules[s++].rules.
length;i+=a.rules.length,s++}}if(r)t.adoptedStyleSheets.indexOf(this.sheet)<0&&(t.adoptedStyleSheets=[this.sheet,...t.adoptedStyleSheets]);else{if(o){let a="";for(let f=0;f<
this.modules.length;f++)a+=this.modules[f].getRules()+`
`;this.styleTag.textContent=a}let l=t.head||t;this.styleTag.parentNode!=l&&l.insertBefore(this.styleTag,l.firstChild)}}setNonce(e){this.styleTag&&this.styleTag.
getAttribute("nonce")!=e&&this.styleTag.setAttribute("nonce",e)}};var Cn,Pe=new C;function Qr(n){return $.Facet.define({combine:n?e=>e.concat(n):void 0})}var lo=new C,J=class{constructor(e,t,r=[],i=""){this.data=e,this.name=i,
$.EditorState.prototype.hasOwnProperty("tree")||Object.defineProperty($.EditorState.prototype,"tree",{get(){return ne(this)}}),this.parser=t,this.extension=[Qe.
of(this),$.EditorState.languageData.of((s,o,l)=>{let a=Vr(s,o,l),f=a.type.prop(Pe);if(!f)return[];let h=s.facet(f),c=a.type.prop(lo);if(c){let u=a.resolve(o-a.from,
l);for(let p of c)if(p.test(u,s)){let m=s.facet(p.facet);return p.type=="replace"?m:m.concat(h)}}return h})].concat(r)}isActiveAt(e,t,r=-1){return Vr(e,t,r).type.
prop(Pe)==this.data}findRegions(e){let t=e.facet(Qe);if(t?.data==this.data)return[{from:0,to:e.doc.length}];if(!t||!t.allowsNesting)return[];let r=[],i=(s,o)=>{
if(s.prop(Pe)==this.data){r.push({from:o,to:o+s.length});return}let l=s.prop(C.mounted);if(l){if(l.tree.prop(Pe)==this.data){if(l.overlay)for(let a of l.overlay)
r.push({from:a.from+o,to:a.to+o});else r.push({from:o,to:o+s.length});return}else if(l.overlay){let a=r.length;if(i(l.tree,l.overlay[0].from+o),r.length>a)return}}
for(let a=0;a<s.children.length;a++){let f=s.children[a];f instanceof E&&i(f,s.positions[a]+o)}};return i(ne(e),0),r}get allowsNesting(){return!0}};J.setState=$.StateEffect.
define();function Vr(n,e,t){let r=n.facet(Qe),i=ne(n).topNode;if(!r||r.allowsNesting)for(let s=i;s;s=s.enter(e,t,N.ExcludeBuffers|N.EnterBracketed))s.type.isTop&&
(i=s);return i}function ne(n){let e=n.field(J.state,!1);return e?e.tree:E.empty}function Zr(n,e,t=50){var r;let i=(r=n.field(J.state,!1))===null||r===void 0?void 0:r.context;if(!i)
return null;let s=i.viewport;i.updateViewport({from:0,to:e});let o=i.isDone(e)||i.work(t,e)?i.tree:null;return i.updateViewport(s),o}var Ln=class{constructor(e){this.doc=e,this.cursorPos=0,this.string="",this.cursor=e.iter()}get length(){return this.doc.length}syncTo(e){return this.string=this.
cursor.next(e-this.cursorPos).value,this.cursorPos=e+this.string.length,this.cursorPos-this.string.length}chunk(e){return this.syncTo(e),this.string}get lineChunks(){
return!0}read(e,t){let r=this.cursorPos-this.string.length;return e<r||t>=this.cursorPos?this.doc.sliceString(e,t):this.string.slice(e-r,t-r)}},ft=null,Mn=class n{constructor(e,t,r=[],i,s,o,l,a){
this.parser=e,this.state=t,this.fragments=r,this.tree=i,this.treeLen=s,this.viewport=o,this.skipped=l,this.scheduleOn=a,this.parse=null,this.tempSkipped=[]}static create(e,t,r){
return new n(e,t,[],E.empty,0,r,[],null)}startParse(){return this.parser.startParse(new Ln(this.state.doc),this.fragments)}work(e,t){return t!=null&&t>=this.state.
doc.length&&(t=void 0),this.tree!=E.empty&&this.isDone(t??this.state.doc.length)?(this.takeTree(),!0):this.withContext(()=>{var r;if(typeof e=="number"){let i=Date.
now()+e;e=()=>Date.now()>i}for(this.parse||(this.parse=this.startParse()),t!=null&&(this.parse.stoppedAt==null||this.parse.stoppedAt>t)&&t<this.state.doc.length&&
this.parse.stopAt(t);;){let i=this.parse.advance();if(i)if(this.fragments=this.withoutTempSkipped(Te.addTree(i,this.fragments,this.parse.stoppedAt!=null)),this.
treeLen=(r=this.parse.stoppedAt)!==null&&r!==void 0?r:this.state.doc.length,this.tree=i,this.parse=null,this.treeLen<(t??this.state.doc.length))this.parse=this.
startParse();else return!0;if(e())return!1}})}takeTree(){let e,t;this.parse&&(e=this.parse.parsedPos)>=this.treeLen&&((this.parse.stoppedAt==null||this.parse.stoppedAt>
e)&&this.parse.stopAt(e),this.withContext(()=>{for(;!(t=this.parse.advance()););}),this.treeLen=e,this.tree=t,this.fragments=this.withoutTempSkipped(Te.addTree(
this.tree,this.fragments,!0)),this.parse=null)}withContext(e){let t=ft;ft=this;try{return e()}finally{ft=t}}withoutTempSkipped(e){for(let t;t=this.tempSkipped.pop();)
e=Gr(e,t.from,t.to);return e}changes(e,t){let{fragments:r,tree:i,treeLen:s,viewport:o,skipped:l}=this;if(this.takeTree(),!e.empty){let a=[];if(e.iterChangedRanges(
(f,h,c,u)=>a.push({fromA:f,toA:h,fromB:c,toB:u})),r=Te.applyChanges(r,a),i=E.empty,s=0,o={from:e.mapPos(o.from,-1),to:e.mapPos(o.to,1)},this.skipped.length){l=[];
for(let f of this.skipped){let h=e.mapPos(f.from,1),c=e.mapPos(f.to,-1);h<c&&l.push({from:h,to:c})}}}return new n(this.parser,t,r,i,s,o,l,this.scheduleOn)}updateViewport(e){
if(this.viewport.from==e.from&&this.viewport.to==e.to)return!1;this.viewport=e;let t=this.skipped.length;for(let r=0;r<this.skipped.length;r++){let{from:i,to:s}=this.
skipped[r];i<e.to&&s>e.from&&(this.fragments=Gr(this.fragments,i,s),this.skipped.splice(r--,1))}return this.skipped.length>=t?!1:(this.reset(),!0)}reset(){this.
parse&&(this.takeTree(),this.parse=null)}skipUntilInView(e,t){this.skipped.push({from:e,to:t})}static getSkippingParser(e){return new class extends Je{createParse(t,r,i){
let s=i[0].from,o=i[i.length-1].to;return{parsedPos:s,advance(){let a=ft;if(a){for(let f of i)a.tempSkipped.push(f);e&&(a.scheduleOn=a.scheduleOn?Promise.all([a.
scheduleOn,e]):e)}return this.parsedPos=o,new E(j.none,[],[],o-s)},stoppedAt:null,stopAt(){}}}}}isDone(e){e=Math.min(e,this.state.doc.length);let t=this.fragments;
return this.treeLen>=e&&t.length&&t[0].from==0&&t[0].to>=e}static get(){return ft}};function Gr(n,e,t){return Te.applyChanges(n,[{fromA:e,toA:t,fromB:e,toB:t}])}
var ct=class n{constructor(e){this.context=e,this.tree=e.tree}apply(e){if(!e.docChanged&&this.tree==this.context.tree)return this;let t=this.context.changes(e.changes,
e.state),r=this.context.treeLen==e.startState.doc.length?void 0:Math.max(e.changes.mapPos(this.context.treeLen),t.viewport.to);return t.work(20,r)||t.takeTree(),
new n(t)}static init(e){let t=Math.min(3e3,e.doc.length),r=Mn.create(e.facet(Qe).parser,e,{from:0,to:t});return r.work(20,t)||r.takeTree(),new n(r)}};J.state=$.StateField.
define({create:ct.init,update(n,e){for(let t of e.effects)if(t.is(J.setState))return t.value;return e.startState.facet(Qe)!=e.state.facet(Qe)?ct.init(e.state):n.
apply(e)}});var Yr=n=>{let e=setTimeout(()=>n(),500);return()=>clearTimeout(e)};typeof requestIdleCallback<"u"&&(Yr=n=>{let e=-1,t=setTimeout(()=>{e=requestIdleCallback(
n,{timeout:400})},100);return()=>e<0?clearTimeout(t):cancelIdleCallback(e)});var vn=typeof navigator<"u"&&(!((Cn=navigator.scheduling)===null||Cn===void 0)&&Cn.
isInputPending)?()=>navigator.scheduling.isInputPending():null,ao=G.ViewPlugin.fromClass(class{constructor(e){this.view=e,this.working=null,this.workScheduled=0,
this.chunkEnd=-1,this.chunkBudget=-1,this.work=this.work.bind(this),this.scheduleWork()}update(e){let t=this.view.state.field(J.state).context;(t.updateViewport(
e.view.viewport)||this.view.viewport.to>t.treeLen)&&this.scheduleWork(),(e.docChanged||e.selectionSet)&&(this.view.hasFocus&&(this.chunkBudget+=50),this.scheduleWork()),
this.checkAsyncSchedule(t)}scheduleWork(){if(this.working)return;let{state:e}=this.view,t=e.field(J.state);(t.tree!=t.context.tree||!t.context.isDone(e.doc.length))&&
(this.working=Yr(this.work))}work(e){this.working=null;let t=Date.now();if(this.chunkEnd<t&&(this.chunkEnd<0||this.view.hasFocus)&&(this.chunkEnd=t+3e4,this.chunkBudget=
3e3),this.chunkBudget<=0)return;let{state:r,viewport:{to:i}}=this.view,s=r.field(J.state);if(s.tree==s.context.tree&&s.context.isDone(i+1e5))return;let o=Date.now()+
Math.min(this.chunkBudget,100,e&&!vn?Math.max(25,e.timeRemaining()-5):1e9),l=s.context.treeLen<i&&r.doc.length>i+1e3,a=s.context.work(()=>vn&&vn()||Date.now()>o,
i+(l?0:1e5));this.chunkBudget-=Date.now()-t,(a||this.chunkBudget<=0)&&(s.context.takeTree(),this.view.dispatch({effects:J.setState.of(new ct(s.context))})),this.
chunkBudget>0&&!(a&&!l)&&this.scheduleWork(),this.checkAsyncSchedule(s.context)}checkAsyncSchedule(e){e.scheduleOn&&(this.workScheduled++,e.scheduleOn.then(()=>this.
scheduleWork()).catch(t=>(0,G.logException)(this.view.state,t)).then(()=>this.workScheduled--),e.scheduleOn=null)}destroy(){this.working&&this.working()}isWorking(){
return!!(this.working||this.workScheduled>0)}},{eventHandlers:{focus(){this.scheduleWork()}}}),Qe=$.Facet.define({combine(n){return n.length?n[0]:null},enables:n=>[
J.state,ao,G.EditorView.contentAttributes.compute([n],e=>{let t=e.facet(n);return t&&t.name?{"data-language":t.name}:{}})]});var ho=$.Facet.define(),Ne=$.Facet.define({combine:n=>{if(!n.length)return"  ";let e=n[0];if(!e||/\S/.test(e)||Array.from(e).some(t=>t!=e[0]))throw new Error("I\
nvalid indent unit: "+JSON.stringify(n[0]));return e}});function ut(n){let e=n.facet(Ne);return e.charCodeAt(0)==9?n.tabSize*e.length:e.length}function dt(n,e){
let t="",r=n.tabSize,i=n.facet(Ne)[0];if(i=="	"){for(;e>=r;)t+="	",e-=r;i=" "}for(let s=0;s<e;s++)t+=i;return t}function Dn(n,e){n instanceof $.EditorState&&(n=
new Oe(n));for(let r of n.state.facet(ho)){let i=r(n,e);if(i!==void 0)return i}let t=ne(n.state);return t.length>=e?co(n,t,e):null}var Oe=class{constructor(e,t={}){this.state=e,this.options=t,this.unit=ut(e)}lineAt(e,t=1){let r=this.state.doc.lineAt(e),{simulateBreak:i,simulateDoubleBreak:s}=this.
options;return i!=null&&i>=r.from&&i<=r.to?s&&i==e?{text:"",from:e}:(t<0?i<e:i<=e)?{text:r.text.slice(i-r.from),from:i}:{text:r.text.slice(0,i-r.from),from:r.from}:
r}textAfterPos(e,t=1){if(this.options.simulateDoubleBreak&&e==this.options.simulateBreak)return"";let{text:r,from:i}=this.lineAt(e,t);return r.slice(e-i,Math.min(
r.length,e+100-i))}column(e,t=1){let{text:r,from:i}=this.lineAt(e,t),s=this.countColumn(r,e-i),o=this.options.overrideIndentation?this.options.overrideIndentation(
i):-1;return o>-1&&(s+=o-this.countColumn(r,r.search(/\S|$/))),s}countColumn(e,t=e.length){return(0,$.countColumn)(e,this.state.tabSize,t)}lineIndent(e,t=1){let{
text:r,from:i}=this.lineAt(e,t),s=this.options.overrideIndentation;if(s){let o=s(i);if(o>-1)return o}return this.countColumn(r,r.search(/\S|$/))}get simulatedBreak(){
return this.options.simulateBreak||null}},fo=new C;function co(n,e,t){let r=e.resolveStack(t),i=e.resolveInner(t,-1).resolve(t,0).enterUnfinishedNodesBefore(t);
if(i!=r.node){let s=[];for(let o=i;o&&!(o.from<r.node.from||o.to>r.node.to||o.from==r.node.from&&o.type==r.node.type);o=o.parent)s.push(o);for(let o=s.length-1;o>=
0;o--)r={node:s[o],next:r}}return ei(r,n,t)}function ei(n,e,t){for(let r=n;r;r=r.next){let i=po(r.node);if(i)return i(Bn.create(e,t,r))}return 0}function uo(n){
return n.pos==n.options.simulateBreak&&n.options.simulateDoubleBreak}function po(n){let e=n.type.prop(fo);if(e)return e;let t=n.firstChild,r;if(t&&(r=t.type.prop(
C.closedBy))){let i=n.lastChild,s=i&&r.indexOf(i.name)>-1;return o=>yo(o,!0,1,void 0,s&&!uo(o)?i.from:void 0)}return n.parent==null?mo:null}function mo(){return 0}
var Bn=class n extends Oe{constructor(e,t,r){super(e.state,e.options),this.base=e,this.pos=t,this.context=r}get node(){return this.context.node}static create(e,t,r){
return new n(e,t,r)}get textAfter(){return this.textAfterPos(this.pos)}get baseIndent(){return this.baseIndentFor(this.node)}baseIndentFor(e){let t=this.state.doc.
lineAt(e.from);for(;;){let r=e.resolve(t.from);for(;r.parent&&r.parent.from==r.from;)r=r.parent;if(go(r,e))break;t=this.state.doc.lineAt(r.from)}return this.lineIndent(
t.from)}continue(){return ei(this.context.next,this.base,this.pos)}};function go(n,e){for(let t=e;t;t=t.parent)if(n==t)return!0;return!1}function ko(n){let e=n.
node,t=e.childAfter(e.from),r=e.lastChild;if(!t)return null;let i=n.options.simulateBreak,s=n.state.doc.lineAt(t.from),o=i==null||i<=s.from?s.to:Math.min(s.to,i);
for(let l=t.to;;){let a=e.childAfter(l);if(!a||a==r)return null;if(!a.type.isSkipped){if(a.from>=o)return null;let f=/^ */.exec(s.text.slice(t.to-s.from))[0].length;
return{from:t.from,to:t.to+f}}l=a.to}}function yo(n,e,t,r,i){let s=n.textAfter,o=s.match(/^\s*/)[0].length,l=r&&s.slice(o,o+r.length)==r||i==n.pos+o,a=e?ko(n):null;return a?l?n.column(a.from):n.column(
a.to):n.baseIndent+(l?0:n.unit*t)}var In=class n{constructor(e,t){this.specs=e;let r;function i(l){let a=ht.newName();return(r||(r=Object.create(null)))["."+a]=l,a}let s=typeof t.all=="string"?t.
all:t.all?i(t.all):void 0,o=t.scope;this.scope=o instanceof J?l=>l.prop(Pe)==o.data:o?l=>l==o:void 0,this.style=xn(e.map(l=>({tag:l.tag,class:l.class||i(Object.
assign({},l,{tag:null}))})),{all:s}).style,this.module=r?new ht(r):null,this.themeType=t.themeType}static define(e,t){return new n(e,t||{})}};var Ga=In.define([{tag:d.meta,color:"#404740"},{tag:d.link,textDecoration:"underline"},{tag:d.heading,textDecoration:"underline",fontWeight:"bold"},{tag:d.emphasis,
fontStyle:"italic"},{tag:d.strong,fontWeight:"bold"},{tag:d.strikethrough,textDecoration:"line-through"},{tag:d.keyword,color:"#708"},{tag:[d.atom,d.bool,d.url,
d.contentSeparator,d.labelName],color:"#219"},{tag:[d.literal,d.inserted],color:"#164"},{tag:[d.string,d.deleted],color:"#a11"},{tag:[d.regexp,d.escape,d.special(
d.string)],color:"#e40"},{tag:d.definition(d.variableName),color:"#00f"},{tag:d.local(d.variableName),color:"#30a"},{tag:[d.typeName,d.namespace],color:"#085"},
{tag:d.className,color:"#167"},{tag:[d.special(d.variableName),d.macroName],color:"#256"},{tag:d.definition(d.propertyName),color:"#00c"},{tag:d.comment,color:"\
#940"},{tag:d.invalid,color:"#f00"}]);var bo=1e4,xo="()[]{}";var So=new C;function En(n,e,t){let r=n.prop(e<0?C.openedBy:C.closedBy);if(r)return r;if(n.name.length==1){let i=t.indexOf(n.name);if(i>-1&&i%2==(e<0?1:0))return[
t[i+e]]}return null}function Tn(n){let e=n.type.prop(So);return e?e(n.node):n}function Re(n,e,t,r={}){let i=r.maxScanDistance||bo,s=r.brackets||xo,o=ne(n),l=o.resolveInner(
e,t);for(let a=l;a;a=a.parent){let f=En(a.type,t,s);if(f&&a.from<a.to){let h=Tn(a);if(h&&(t>0?e>=h.from&&e<h.to:e>h.from&&e<=h.to))return wo(n,e,t,a,h,f,s)}}return Co(
n,e,t,o,l.type,i,s)}function wo(n,e,t,r,i,s,o){let l=r.parent,a={from:i.from,to:i.to},f=0,h=l?.cursor();if(h&&(t<0?h.childBefore(r.from):h.childAfter(r.to)))do if(t<
0?h.to<=r.from:h.from>=r.to){if(f==0&&s.indexOf(h.type.name)>-1&&h.from<h.to){let c=Tn(h);return{start:a,end:c?{from:c.from,to:c.to}:void 0,matched:!0}}else if(En(
h.type,t,o))f++;else if(En(h.type,-t,o)){if(f==0){let c=Tn(h);return{start:a,end:c&&c.from<c.to?{from:c.from,to:c.to}:void 0,matched:!1}}f--}}while(t<0?h.prevSibling():
h.nextSibling());return{start:a,matched:!1}}function Co(n,e,t,r,i,s,o){if(t<0?!e:e==n.doc.length)return null;let l=t<0?n.sliceDoc(e-1,e):n.sliceDoc(e,e+1),a=o.indexOf(
l);if(a<0||a%2==0!=t>0)return null;let f={from:t<0?e-1:e,to:t>0?e+1:e},h=n.doc.iterRange(e,t>0?n.doc.length:0),c=0;for(let u=0;!h.next().done&&u<=s;){let p=h.value;
t<0&&(u+=p.length);let m=e+u*t;for(let y=t>0?0:p.length-1,V=t>0?p.length:-1;y!=V;y+=t){let P=o.indexOf(p[y]);if(!(P<0||r.resolveInner(m+y,1).type!=i))if(P%2==0==
t>0)c++;else{if(c==1)return{start:f,end:{from:m+y,to:m+y+1},matched:P>>1==a>>1};c--}}t>0&&(u+=p.length)}return h.done?{start:f,matched:!1}:null}var vo=Object.create(null),Kr=[j.none];var Jr=[],Xr=Object.create(null),Ao=Object.create(null);for(let[n,e]of[["variable","variableName"],["variable-2","variableName.special"],["string-2","string.spe\
cial"],["def","variableName.definition"],["tag","tagName"],["attribute","attributeName"],["type","typeName"],["builtin","variableName.standard"],["qualifier","m\
odifier"],["error","invalid"],["header","heading"],["property","propertyName"]])Ao[n]=Lo(vo,e);function An(n,e){Jr.indexOf(n)>-1||(Jr.push(n),console.warn(e))}function Lo(n,e){let t=[];for(let l of e.split(" ")){let a=[];for(let f of l.split(".")){let h=n[f]||
d[f];h?typeof h=="function"?a.length?a=a.map(h):An(f,`Modifier ${f} used at start of tag`):a.length?An(f,`Tag ${f} used as modifier`):a=Array.isArray(h)?h:[h]:An(
f,`Unknown highlighting tag ${f}`)}for(let f of a)t.push(f)}if(!t.length)return 0;let r=e.replace(/ /g,"_"),i=r+" "+t.map(l=>l.id),s=Xr[i];if(s)return s.id;let o=Xr[i]=
j.define({id:Kr.length,name:r,props:[at({[r]:t})]});return Kr.push(o),o.id}var Ka={rtl:G.Decoration.mark({class:"cm-iso",inclusive:!0,attributes:{dir:"rtl"},bidiIsolate:G.Direction.RTL}),ltr:G.Decoration.mark({class:"cm-iso",inclusive:!0,
attributes:{dir:"ltr"},bidiIsolate:G.Direction.LTR}),auto:G.Decoration.mark({class:"cm-iso",inclusive:!0,attributes:{dir:"auto"},bidiIsolate:null})};var Mo=n=>{let{state:e}=n,t=e.doc.lineAt(e.selection.main.from),r=zn(n.state,t.from);return r.line?Bo(n):r.block?Eo(n):!1};function Hn(n,e){return({state:t,dispatch:r})=>{
if(t.readOnly)return!1;let i=n(e,t);return i?(r(t.update(i)),!0):!1}}var Bo=Hn(Po,0);var Io=Hn(hi,0);var Eo=Hn((n,e)=>hi(n,e,Do(e)),0);function zn(n,e){let t=n.languageDataAt("commentTokens",e,1);return t.length?t[0]:{}}var pt=50;function To(n,{open:e,close:t},r,i){
let s=n.sliceDoc(r-pt,r),o=n.sliceDoc(i,i+pt),l=/\s*$/.exec(s)[0].length,a=/^\s*/.exec(o)[0].length,f=s.length-l;if(s.slice(f-e.length,f)==e&&o.slice(a,a+t.length)==
t)return{open:{pos:r-l,margin:l&&1},close:{pos:i+a,margin:a&&1}};let h,c;i-r<=2*pt?h=c=n.sliceDoc(r,i):(h=n.sliceDoc(r,r+pt),c=n.sliceDoc(i-pt,i));let u=/^\s*/.
exec(h)[0].length,p=/\s*$/.exec(c)[0].length,m=c.length-p-t.length;return h.slice(u,u+e.length)==e&&c.slice(m,m+t.length)==t?{open:{pos:r+u+e.length,margin:/\s/.
test(h.charAt(u+e.length))?1:0},close:{pos:i-p-t.length,margin:/\s/.test(c.charAt(m-1))?1:0}}:null}function Do(n){let e=[];for(let t of n.selection.ranges){let r=n.
doc.lineAt(t.from),i=t.to<=r.to?r:n.doc.lineAt(t.to);i.from>r.from&&i.from==t.to&&(i=t.to==r.to+1?r:n.doc.lineAt(t.to-1));let s=e.length-1;s>=0&&e[s].to>r.from?
e[s].to=i.to:e.push({from:r.from+/^\s*/.exec(r.text)[0].length,to:i.to})}return e}function hi(n,e,t=e.selection.ranges){let r=t.map(s=>zn(e,s.from).block);if(!r.
every(s=>s))return null;let i=t.map((s,o)=>To(e,r[o],s.from,s.to));if(n!=2&&!i.every(s=>s))return{changes:e.changes(t.map((s,o)=>i[o]?[]:[{from:s.from,insert:r[o].
open+" "},{from:s.to,insert:" "+r[o].close}]))};if(n!=1&&i.some(s=>s)){let s=[];for(let o=0,l;o<i.length;o++)if(l=i[o]){let a=r[o],{open:f,close:h}=l;s.push({from:f.
pos-a.open.length,to:f.pos+f.margin},{from:h.pos-h.margin,to:h.pos+a.close.length})}return{changes:s}}return null}function Po(n,e,t=e.selection.ranges){let r=[],
i=-1;e:for(let{from:s,to:o}of t){let l=r.length,a=1e9,f;for(let h=s;h<=o;){let c=e.doc.lineAt(h);if(f==null&&(f=zn(e,c.from).line,!f))continue e;if(c.from>i&&(s==
o||o>c.from)){i=c.from;let u=/^\s*/.exec(c.text)[0].length,p=u==c.length,m=c.text.slice(u,u+f.length)==f?u:-1;u<c.text.length&&u<a&&(a=u),r.push({line:c,comment:m,
token:f,indent:u,empty:p,single:!1})}h=c.to+1}if(a<1e9)for(let h=l;h<r.length;h++)r[h].indent<r[h].line.text.length&&(r[h].indent=a);r.length==l+1&&(r[l].single=
!0)}if(n!=2&&r.some(s=>s.comment<0&&(!s.empty||s.single))){let s=[];for(let{line:l,token:a,indent:f,empty:h,single:c}of r)(c||!h)&&s.push({from:l.from+f,insert:a+
" "});let o=e.changes(s);return{changes:o,selection:e.selection.map(o,1)}}else if(n!=1&&r.some(s=>s.comment>=0)){let s=[];for(let{line:o,comment:l,token:a}of r)
if(l>=0){let f=o.from+l,h=f+a.length;o.text[h-o.from]==" "&&h++,s.push({from:f,to:h})}return{changes:s}}return null}var On=b.Annotation.define(),Oo=b.Annotation.
define(),No=b.Facet.define(),fi=b.Facet.define({combine(n){return(0,b.combineConfig)(n,{minDepth:100,newGroupDelay:500,joinToEvent:(e,t)=>t},{minDepth:Math.max,
newGroupDelay:Math.min,joinToEvent:(e,t)=>(r,i)=>e(r,i)||t(r,i)})}}),ci=b.StateField.define({create(){return Fe.empty},update(n,e){let t=e.state.facet(fi),r=e.annotation(
On);if(r){let a=oe.fromTransaction(e,r.selection),f=r.side,h=f==0?n.undone:n.done;return a?h=Pt(h,h.length,t.minDepth,a):h=mi(h,e.startState.selection),new Fe(f==
0?r.rest:h,f==0?h:r.rest)}let i=e.annotation(Oo);if((i=="full"||i=="before")&&(n=n.isolate()),e.annotation(b.Transaction.addToHistory)===!1)return e.changes.empty?
n:n.addMapping(e.changes.desc);let s=oe.fromTransaction(e),o=e.annotation(b.Transaction.time),l=e.annotation(b.Transaction.userEvent);return s?n=n.addChanges(s,
o,l,t,e):e.selection&&(n=n.addSelection(e.startState.selection,o,l,t.newGroupDelay)),(i=="full"||i=="after")&&(n=n.isolate()),n},toJSON(n){return{done:n.done.map(
e=>e.toJSON()),undone:n.undone.map(e=>e.toJSON())}},fromJSON(n){return new Fe(n.done.map(oe.fromJSON),n.undone.map(oe.fromJSON))}});function ui(n={}){return[ci,
fi.of(n),be.EditorView.domEventHandlers({beforeinput(e,t){let r=e.inputType=="historyUndo"?di:e.inputType=="historyRedo"?Nn:null;return r?(e.preventDefault(),r(
t)):!1}})]}function Ot(n,e){return function({state:t,dispatch:r}){if(!e&&t.readOnly)return!1;let i=t.field(ci,!1);if(!i)return!1;let s=i.pop(n,t,e);return s?(r(s),!0):!1}}
var di=Ot(0,!1),Nn=Ot(1,!1),Ro=Ot(0,!0),Fo=Ot(1,!0);var oe=class n{constructor(e,t,r,i,s){this.changes=e,this.effects=t,this.mapped=r,this.startSelection=i,this.selectionsAfter=s}setSelAfter(e){return new n(this.
changes,this.effects,this.mapped,this.startSelection,e)}toJSON(){var e,t,r;return{changes:(e=this.changes)===null||e===void 0?void 0:e.toJSON(),mapped:(t=this.mapped)===
null||t===void 0?void 0:t.toJSON(),startSelection:(r=this.startSelection)===null||r===void 0?void 0:r.toJSON(),selectionsAfter:this.selectionsAfter.map(i=>i.toJSON())}}static fromJSON(e){
return new n(e.changes&&b.ChangeSet.fromJSON(e.changes),[],e.mapped&&b.ChangeDesc.fromJSON(e.mapped),e.startSelection&&b.EditorSelection.fromJSON(e.startSelection),
e.selectionsAfter.map(b.EditorSelection.fromJSON))}static fromTransaction(e,t){let r=ie;for(let i of e.startState.facet(No)){let s=i(e);s.length&&(r=r.concat(s))}
return!r.length&&e.changes.empty?null:new n(e.changes.invert(e.startState.doc),r,void 0,t||e.startState.selection,ie)}static selection(e){return new n(void 0,ie,
void 0,void 0,e)}};function Pt(n,e,t,r){let i=e+1>t+20?e-t-1:0,s=n.slice(i,e);return s.push(r),s}function Ho(n,e){let t=[],r=!1;return n.iterChangedRanges((i,s)=>t.
push(i,s)),e.iterChangedRanges((i,s,o,l)=>{for(let a=0;a<t.length;){let f=t[a++],h=t[a++];l>=f&&o<=h&&(r=!0)}}),r}function zo(n,e){return n.ranges.length==e.ranges.
length&&n.ranges.filter((t,r)=>t.empty!=e.ranges[r].empty).length===0}function pi(n,e){return n.length?e.length?n.concat(e):n:e}var ie=[],Wo=200;function mi(n,e){
if(n.length){let t=n[n.length-1],r=t.selectionsAfter.slice(Math.max(0,t.selectionsAfter.length-Wo));return r.length&&r[r.length-1].eq(e)?n:(r.push(e),Pt(n,n.length-
1,1e9,t.setSelAfter(r)))}else return[oe.selection([e])]}function Uo(n){let e=n[n.length-1],t=n.slice();return t[n.length-1]=e.setSelAfter(e.selectionsAfter.slice(
0,e.selectionsAfter.length-1)),t}function Pn(n,e){if(!n.length)return n;let t=n.length,r=ie;for(;t;){let i=_o(n[t-1],e,r);if(i.changes&&!i.changes.empty||i.effects.
length){let s=n.slice(0,t);return s[t-1]=i,s}else e=i.mapped,t--,r=i.selectionsAfter}return r.length?[oe.selection(r)]:ie}function _o(n,e,t){let r=pi(n.selectionsAfter.
length?n.selectionsAfter.map(l=>l.map(e)):ie,t);if(!n.changes)return oe.selection(r);let i=n.changes.map(e),s=e.mapDesc(n.changes,!0),o=n.mapped?n.mapped.composeDesc(
s):s;return new oe(i,b.StateEffect.mapEffects(n.effects,e),o,n.startSelection.map(s),r)}var $o=/^(input\.type|delete)($|\.)/,Fe=class n{constructor(e,t,r=0,i=void 0){
this.done=e,this.undone=t,this.prevTime=r,this.prevUserEvent=i}isolate(){return this.prevTime?new n(this.done,this.undone):this}addChanges(e,t,r,i,s){let o=this.
done,l=o[o.length-1];return l&&l.changes&&!l.changes.empty&&e.changes&&(!r||$o.test(r))&&(!l.selectionsAfter.length&&t-this.prevTime<i.newGroupDelay&&i.joinToEvent(
s,Ho(l.changes,e.changes))||r=="input.type.compose")?o=Pt(o,o.length-1,i.minDepth,new oe(e.changes.compose(l.changes),pi(b.StateEffect.mapEffects(e.effects,l.changes),
l.effects),l.mapped,l.startSelection,ie)):o=Pt(o,o.length,i.minDepth,e),new n(o,ie,t,r)}addSelection(e,t,r,i){let s=this.done.length?this.done[this.done.length-
1].selectionsAfter:ie;return s.length>0&&t-this.prevTime<i&&r==this.prevUserEvent&&r&&/^select($|\.)/.test(r)&&zo(s[s.length-1],e)?this:new n(mi(this.done,e),this.
undone,t,r)}addMapping(e){return new n(Pn(this.done,e),Pn(this.undone,e),this.prevTime,this.prevUserEvent)}pop(e,t,r){let i=e==0?this.done:this.undone;if(i.length==
0)return null;let s=i[i.length-1],o=s.selectionsAfter[0]||(s.startSelection?s.startSelection.map(s.changes.invertedDesc,1):t.selection);if(r&&s.selectionsAfter.
length)return t.update({selection:s.selectionsAfter[s.selectionsAfter.length-1],annotations:On.of({side:e,rest:Uo(i),selection:o}),userEvent:e==0?"select.undo":
"select.redo",scrollIntoView:!0});if(s.changes){let l=i.length==1?ie:i.slice(0,i.length-1);return s.mapped&&(l=Pn(l,s.mapped)),t.update({changes:s.changes,selection:s.
startSelection,effects:s.effects,annotations:On.of({side:e,rest:l,selection:o}),filter:!1,userEvent:e==0?"undo":"redo",scrollIntoView:!0})}else return null}};Fe.
empty=new Fe(ie,ie);var gi=[{key:"Mod-z",run:di,preventDefault:!0},{key:"Mod-y",mac:"Mod-Shift-z",run:Nn,preventDefault:!0},{linux:"Ctrl-Shift-z",run:Nn,preventDefault:!0},
{key:"Mod-u",run:Ro,preventDefault:!0},{key:"Alt-u",mac:"Mod-Shift-u",run:Fo,preventDefault:!0}];function Ze(n,e){return b.EditorSelection.create(n.ranges.map(e),
n.mainIndex)}function le(n,e){return n.update({selection:e,scrollIntoView:!0,userEvent:"select"})}function ae({state:n,dispatch:e},t){let r=Ze(n.selection,t);return r.
eq(n.selection,!0)?!1:(e(le(n,r)),!0)}function Nt(n,e){return b.EditorSelection.cursor(e?n.to:n.from)}function ki(n,e){return ae(n,t=>t.empty?n.moveByChar(t,e):
Nt(t,e))}function K(n){return n.textDirectionAt(n.state.selection.main.head)==be.Direction.LTR}var yi=n=>ki(n,!K(n)),bi=n=>ki(n,K(n));function xi(n,e){return ae(n,t=>t.empty?n.moveByGroup(t,e):Nt(t,e))}var jo=n=>xi(n,!K(n)),qo=n=>xi(n,K(n));var Ya=typeof Intl<"u"&&Intl.Segmenter?new Intl.Segmenter(void 0,{granularity:"word"}):null;function Vo(n,e,t){if(e.type.prop(t))return!0;let r=e.to-e.from;return r&&(r>2||/[^\s,.;:]/.test(n.sliceDoc(e.from,e.to)))||e.firstChild}function Rt(n,e,t){let r=ne(
n).resolveInner(e.head),i=t?C.closedBy:C.openedBy;for(let a=e.head;;){let f=t?r.childAfter(a):r.childBefore(a);if(!f)break;Vo(n,f,i)?r=f:a=t?f.to:f.from}let s=r.
type.prop(i),o,l;return s&&(o=t?Re(n,r.from,1):Re(n,r.to,-1))&&o.matched?l=t?o.end.to:o.end.from:l=t?r.to:r.from,b.EditorSelection.cursor(l,t?-1:1)}var Go=n=>ae(
n,e=>Rt(n.state,e,!K(n))),Ko=n=>ae(n,e=>Rt(n.state,e,K(n)));function Si(n,e){return ae(n,t=>{if(!t.empty)return Nt(t,e);let r=n.moveVertically(t,e);return r.head!=
t.head?r:n.moveToLineBoundary(t,e)})}var wi=n=>Si(n,!1),Ci=n=>Si(n,!0);function vi(n){let e=n.scrollDOM.clientHeight<n.scrollDOM.scrollHeight-2,t=0,r=0,i;if(e){
for(let s of n.state.facet(be.EditorView.scrollMargins)){let o=s(n);o?.top&&(t=Math.max(o?.top,t)),o?.bottom&&(r=Math.max(o?.bottom,r))}i=n.scrollDOM.clientHeight-
t-r}else i=(n.dom.ownerDocument.defaultView||window).innerHeight;return{marginTop:t,marginBottom:r,selfScroll:e,height:Math.max(n.defaultLineHeight,i-5)}}function Ai(n,e){
let t=vi(n),{state:r}=n,i=Ze(r.selection,o=>o.empty?n.moveVertically(o,e,t.height):Nt(o,e));if(i.eq(r.selection))return!1;let s;if(t.selfScroll){let o=n.coordsAtPos(
r.selection.main.head),l=n.scrollDOM.getBoundingClientRect(),a=l.top+t.marginTop,f=l.bottom-t.marginBottom;o&&o.top>a&&o.bottom<f&&(s=be.EditorView.scrollIntoView(
i.main.head,{y:"start",yMargin:o.top-a}))}return n.dispatch(le(r,i),{effects:s}),!0}var ti=n=>Ai(n,!1),Rn=n=>Ai(n,!0);function Me(n,e,t){let r=n.lineBlockAt(e.head),
i=n.moveToLineBoundary(e,t);if(i.head==e.head&&i.head!=(t?r.to:r.from)&&(i=n.moveToLineBoundary(e,t,!1)),!t&&i.head==r.from&&r.length){let s=/^\s*/.exec(n.state.
sliceDoc(r.from,Math.min(r.from+100,r.to)))[0].length;s&&e.head!=r.from+s&&(i=b.EditorSelection.cursor(r.from+s))}return i}var Jo=n=>ae(n,e=>Me(n,e,!0)),Xo=n=>ae(
n,e=>Me(n,e,!1)),Qo=n=>ae(n,e=>Me(n,e,!K(n))),Zo=n=>ae(n,e=>Me(n,e,K(n))),Yo=n=>ae(n,e=>n.moveToLineBoundary(e,!1,!1)),el=n=>ae(n,e=>n.moveToLineBoundary(e,!0,!1));
function tl(n,e,t){let r=!1,i=Ze(n.selection,s=>{let o=Re(n,s.head,-1)||Re(n,s.head,1)||s.head>0&&Re(n,s.head-1,1)||s.head<n.doc.length&&Re(n,s.head+1,-1);if(!o||
!o.end)return s;r=!0;let l=o.start.from==s.head?o.end.to:o.end.from;return t?b.EditorSelection.range(s.anchor,l):b.EditorSelection.cursor(l)});return r?(e(le(n,
i)),!0):!1}var nl=({state:n,dispatch:e})=>tl(n,e,!1);function se(n,e,t){let r=Ze(n.state.selection,i=>{i.undirectional&&i.head>=i.anchor!=e&&(i=b.EditorSelection.range(i.head,i.anchor));let s=t(i);return b.EditorSelection.
range(i.anchor,s.head,s.goalColumn,s.bidiLevel||void 0,s.assoc)});return r.eq(n.state.selection)?!1:(n.dispatch(le(n.state,r)),!0)}function Li(n,e){return se(n,
e,t=>n.moveByChar(t,e))}var Mi=n=>Li(n,!K(n)),Bi=n=>Li(n,K(n));function Ii(n,e){return se(n,e,t=>n.moveByGroup(t,e))}var rl=n=>Ii(n,!K(n)),il=n=>Ii(n,K(n));var sl=n=>{let e=!K(n);return se(n,e,t=>Rt(n.state,t,e))},ol=n=>{let e=K(n);return se(n,e,t=>Rt(n.state,t,e))};function Ei(n,e){return se(n,e,t=>n.moveVertically(
t,e))}var Ti=n=>Ei(n,!1),Di=n=>Ei(n,!0);function Pi(n,e){return se(n,e,t=>n.moveVertically(t,e,vi(n).height))}var ni=n=>Pi(n,!1),ri=n=>Pi(n,!0),ll=n=>se(n,!0,e=>Me(
n,e,!0)),al=n=>se(n,!1,e=>Me(n,e,!1)),hl=n=>{let e=!K(n);return se(n,e,t=>Me(n,t,e))},fl=n=>{let e=K(n);return se(n,e,t=>Me(n,t,e))},cl=n=>se(n,!1,e=>b.EditorSelection.
cursor(n.lineBlockAt(e.head).from)),ul=n=>se(n,!0,e=>b.EditorSelection.cursor(n.lineBlockAt(e.head).to)),ii=({state:n,dispatch:e})=>(e(le(n,{anchor:0})),!0),si=({
state:n,dispatch:e})=>(e(le(n,{anchor:n.doc.length})),!0),oi=({state:n,dispatch:e})=>(e(le(n,{anchor:n.selection.main.anchor,head:0})),!0),li=({state:n,dispatch:e})=>(e(
le(n,{anchor:n.selection.main.anchor,head:n.doc.length})),!0),dl=({state:n,dispatch:e})=>(e(n.update({selection:{anchor:0,head:n.doc.length},userEvent:"select"})),
!0),pl=({state:n,dispatch:e})=>{let t=Ft(n).map(({from:r,to:i})=>b.EditorSelection.undirectionalRange(r,Math.min(i+1,n.doc.length)));return e(n.update({selection:b.EditorSelection.
create(t),userEvent:"select"})),!0},ml=({state:n,dispatch:e})=>{let t=Ze(n.selection,r=>{let i=ne(n),s=i.resolveStack(r.from,1);if(r.empty){let o=i.resolveStack(
r.from,-1);o.node.from>=s.node.from&&o.node.to<=s.node.to&&(s=o)}for(let o=s;o;o=o.next){let{node:l}=o;if((l.from<r.from&&l.to>=r.to||l.to>r.to&&l.from<=r.from)&&
o.next)return b.EditorSelection.undirectionalRange(l.from,l.to)}return r});return t.eq(n.selection)?!1:(e(le(n,t)),!0)};function Oi(n,e){let{state:t}=n,r=t.selection,
i=t.selection.ranges.slice();for(let s of t.selection.ranges){let o=t.doc.lineAt(s.head);if(e?o.to<n.state.doc.length:o.from>0)for(let l=s;;){let a=n.moveVertically(
l,e);if(a.head<o.from||a.head>o.to){i.some(f=>f.head==a.head)||i.push(a);break}else{if(a.head==l.head)break;l=a}}}return i.length==r.ranges.length?!1:(n.dispatch(
le(t,b.EditorSelection.create(i,i.length-1))),!0)}var gl=n=>Oi(n,!1),kl=n=>Oi(n,!0),yl=({state:n,dispatch:e})=>{let t=n.selection,r=null;return t.ranges.length>
1?r=b.EditorSelection.create([t.main]):t.main.empty||(r=b.EditorSelection.create([b.EditorSelection.cursor(t.main.head)])),r?(e(le(n,r)),!0):!1};function mt(n,e){
if(n.state.readOnly)return!1;let t="delete.selection",{state:r}=n,i=r.changeByRange(s=>{let{from:o,to:l}=s;if(o==l){let a=e(s);a<o?(t="delete.backward",a=Dt(n,a,
!1)):a>o&&(t="delete.forward",a=Dt(n,a,!0)),o=Math.min(o,a),l=Math.max(l,a)}else o=Dt(n,o,!1),l=Dt(n,l,!0);return o==l?{range:s}:{changes:{from:o,to:l},range:b.EditorSelection.
cursor(o,o<s.head?-1:1)}});return i.changes.empty?!1:(n.dispatch(r.update(i,{scrollIntoView:!0,userEvent:t,effects:t=="delete.selection"?be.EditorView.announce.
of(r.phrase("Selection deleted")):void 0})),!0)}function Dt(n,e,t){if(n instanceof be.EditorView)for(let r of n.state.facet(be.EditorView.atomicRanges).map(i=>i(
n)))r.between(e,e,(i,s)=>{i<e&&s>e&&(e=t?s:i)});return e}var Wn=(n,e,t)=>mt(n,r=>{let i=r.from,{state:s}=n,o=s.doc.lineAt(i),l,a;if(t&&!e&&i>o.from&&i<o.from+200&&
!/[^ \t]/.test(l=o.text.slice(0,i-o.from))){if(l[l.length-1]=="	")return i-1;let f=(0,b.countColumn)(l,s.tabSize),h=f%ut(s)||ut(s);for(let c=0;c<h&&l[l.length-1-
c]==" ";c++)i--;a=i}else a=(0,b.findClusterBreak)(o.text,i-o.from,e,e)+o.from,a==i&&o.number!=(e?s.doc.lines:1)?a+=e?1:-1:!e&&/[\ufe00-\ufe0f]/.test(o.text.slice(
a-o.from,i-o.from))&&(a=(0,b.findClusterBreak)(o.text,a-o.from,!1,!1)+o.from);return a}),Fn=n=>Wn(n,!1,!0),Ni=n=>Wn(n,!1,!1),Ri=n=>Wn(n,!0,!1),Fi=(n,e)=>mt(n,t=>{
let r=t.head,{state:i}=n,s=i.doc.lineAt(r),o=i.charCategorizer(r);for(let l=null;;){if(r==(e?s.to:s.from)){r==t.head&&s.number!=(e?i.doc.lines:1)&&(r+=e?1:-1);break}
let a=(0,b.findClusterBreak)(s.text,r-s.from,e)+s.from,f=s.text.slice(Math.min(r,a)-s.from,Math.max(r,a)-s.from),h=o(f);if(l!=null&&h!=l)break;(f!=" "||r!=t.head)&&
(l=h),r=a}return r}),Hi=n=>Fi(n,!1),bl=n=>Fi(n,!0);var xl=n=>mt(n,e=>{let t=n.lineBlockAt(e.head).to;return e.head<t?t:Math.min(n.state.doc.length,e.head+1)});var Sl=n=>mt(n,e=>{let t=n.moveToLineBoundary(e,!1).head;return e.head>t?t:Math.max(0,e.head-1)}),wl=n=>mt(n,e=>{let t=n.moveToLineBoundary(e,!0).head;return e.
head<t?t:Math.min(n.state.doc.length,e.head+1)});var Cl=({state:n,dispatch:e})=>{if(n.readOnly)return!1;let t=n.changeByRange(r=>({changes:{from:r.from,to:r.to,insert:b.Text.of(["",""])},range:b.EditorSelection.
cursor(r.from)}));return e(n.update(t,{scrollIntoView:!0,userEvent:"input"})),!0},vl=({state:n,dispatch:e})=>{if(n.readOnly)return!1;let t=n.changeByRange(r=>{if(!r.
empty||r.from==0||r.from==n.doc.length)return{range:r};let i=r.from,s=n.doc.lineAt(i),o=i==s.from?i-1:(0,b.findClusterBreak)(s.text,i-s.from,!1)+s.from,l=i==s.to?
i+1:(0,b.findClusterBreak)(s.text,i-s.from,!0)+s.from;return{changes:{from:o,to:l,insert:n.doc.slice(i,l).append(n.doc.slice(o,i))},range:b.EditorSelection.cursor(
l)}});return t.changes.empty?!1:(e(n.update(t,{scrollIntoView:!0,userEvent:"move.character"})),!0)};function Ft(n){let e=[],t=-1;for(let r of n.selection.ranges){
let i=n.doc.lineAt(r.from),s=n.doc.lineAt(r.to);if(!r.empty&&r.to==s.from&&(s=n.doc.lineAt(r.to-1)),t>=i.number){let o=e[e.length-1];o.to=s.to,o.ranges.push(r)}else
e.push({from:i.from,to:s.to,ranges:[r]});t=s.number+1}return e}function zi(n,e,t){if(n.readOnly)return!1;let r=[],i=[];for(let s of Ft(n)){if(t?s.to==n.doc.length:
s.from==0)continue;let o=n.doc.lineAt(t?s.to+1:s.from-1),l=o.length+1;if(t){r.push({from:s.to,to:o.to},{from:s.from,insert:o.text+n.lineBreak});for(let a of s.ranges)
i.push(b.EditorSelection.range(Math.min(n.doc.length,a.anchor+l),Math.min(n.doc.length,a.head+l)))}else{r.push({from:o.from,to:s.from},{from:s.to,insert:n.lineBreak+
o.text});for(let a of s.ranges)i.push(b.EditorSelection.range(a.anchor-l,a.head-l))}}return r.length?(e(n.update({changes:r,scrollIntoView:!0,selection:b.EditorSelection.
create(i,n.selection.mainIndex),userEvent:"move.line"})),!0):!1}var Al=({state:n,dispatch:e})=>zi(n,e,!1),Ll=({state:n,dispatch:e})=>zi(n,e,!0);function Wi(n,e,t){
if(n.readOnly)return!1;let r=[];for(let s of Ft(n))t?r.push({from:s.from,insert:n.doc.slice(s.from,s.to)+n.lineBreak}):r.push({from:s.to,insert:n.lineBreak+n.doc.
slice(s.from,s.to)});let i=n.changes(r);return e(n.update({changes:i,selection:n.selection.map(i,t?1:-1),scrollIntoView:!0,userEvent:"input.copyline"})),!0}var Ml=({
state:n,dispatch:e})=>Wi(n,e,!1),Bl=({state:n,dispatch:e})=>Wi(n,e,!0),Il=n=>{if(n.state.readOnly)return!1;let{state:e}=n,t=e.changes(Ft(e).map(({from:i,to:s})=>(i>
0?i--:s<e.doc.length&&s++,{from:i,to:s}))),r=Ze(e.selection,i=>{let s;if(n.lineWrapping){let o=n.lineBlockAt(i.head),l=n.coordsAtPos(i.head,i.assoc||1);l&&(s=o.
bottom+n.documentTop-l.bottom+n.defaultLineHeight/2)}return n.moveVertically(i,!0,s)}).map(t);return n.dispatch({changes:t,selection:r,scrollIntoView:!0,userEvent:"\
delete.line"}),!0};function El(n,e){if(/\(\)|\[\]|\{\}/.test(n.sliceDoc(e-1,e+1)))return{from:e,to:e};let t=ne(n).resolveInner(e),r=t.childBefore(e),i=t.childAfter(e),s;return r&&
i&&r.to<=e&&i.from>=e&&(s=r.type.prop(C.closedBy))&&s.indexOf(i.name)>-1&&n.doc.lineAt(r.to).from==n.doc.lineAt(i.from).from&&!/\S/.test(n.sliceDoc(r.to,i.from))?
{from:r.to,to:i.from}:null}var ai=Ui(!1),Tl=Ui(!0);function Ui(n){return({state:e,dispatch:t})=>{if(e.readOnly)return!1;let r=e.changeByRange(i=>{let{from:s,to:o}=i,
l=e.doc.lineAt(s),a=!n&&s==o&&El(e,s);n&&(s=o=(o<=l.to?l:e.doc.lineAt(o)).to);let f=new Oe(e,{simulateBreak:s,simulateDoubleBreak:!!a}),h=Dn(f,s);for(h==null&&(h=
(0,b.countColumn)(/^\s*/.exec(e.doc.lineAt(s).text)[0],e.tabSize));o<l.to&&/\s/.test(l.text[o-l.from]);)o++;a?{from:s,to:o}=a:s>l.from&&s<l.from+100&&!/\S/.test(
l.text.slice(0,s))&&(s=l.from);let c=["",dt(e,h)];return a&&c.push(dt(e,f.lineIndent(l.from,-1))),{changes:{from:s,to:o,insert:b.Text.of(c)},range:b.EditorSelection.
cursor(s+1+c[1].length)}});return t(e.update(r,{scrollIntoView:!0,userEvent:"input"})),!0}}function Un(n,e){let t=-1;return n.changeByRange(r=>{let i=[];for(let o=r.
from;o<=r.to;){let l=n.doc.lineAt(o);l.number>t&&(r.empty||r.to>l.from)&&(e(l,i,r),t=l.number),o=l.to+1}let s=n.changes(i);return{changes:i,range:b.EditorSelection.
range(s.mapPos(r.anchor,1),s.mapPos(r.head,1))}})}var Dl=({state:n,dispatch:e})=>{if(n.readOnly)return!1;let t=Object.create(null),r=new Oe(n,{overrideIndentation:s=>{
let o=t[s];return o??-1}}),i=Un(n,(s,o,l)=>{let a=Dn(r,s.from);if(a==null)return;/\S/.test(s.text)||(a=0);let f=/^\s*/.exec(s.text)[0],h=dt(n,a);(f!=h||l.from<s.
from+f.length)&&(t[s.from]=a,o.push({from:s.from,to:s.from+f.length,insert:h}))});return i.changes.empty||e(n.update(i,{userEvent:"indent"})),!0},Ht=({state:n,dispatch:e})=>n.
readOnly?!1:(e(n.update(Un(n,(t,r)=>{r.push({from:t.from,insert:n.facet(Ne)})}),{userEvent:"input.indent"})),!0),_n=({state:n,dispatch:e})=>n.readOnly?!1:(e(n.update(
Un(n,(t,r)=>{let i=/^\s*/.exec(t.text)[0];if(!i)return;let s=(0,b.countColumn)(i,n.tabSize),o=0,l=dt(n,Math.max(0,s-ut(n)));for(;o<i.length&&o<l.length&&i.charCodeAt(
o)==l.charCodeAt(o);)o++;r.push({from:t.from+o,to:t.from+i.length,insert:l.slice(o)})}),{userEvent:"delete.dedent"})),!0),Pl=n=>(n.setTabFocusMode(),!0);var _i=({state:n,dispatch:e})=>n.selection.ranges.some(t=>!t.empty)?Ht({state:n,dispatch:e}):(e(n.update(n.replaceSelection("	"),{scrollIntoView:!0,userEvent:"i\
nput"})),!0),Ol=[{key:"Ctrl-b",run:yi,shift:Mi,preventDefault:!0},{key:"Ctrl-f",run:bi,shift:Bi},{key:"Ctrl-p",run:wi,shift:Ti},{key:"Ctrl-n",run:Ci,shift:Di},{
key:"Ctrl-a",run:Yo,shift:cl},{key:"Ctrl-e",run:el,shift:ul},{key:"Ctrl-d",run:Ri},{key:"Ctrl-h",run:Fn},{key:"Ctrl-k",run:xl},{key:"Ctrl-Alt-h",run:Hi},{key:"C\
trl-o",run:Cl},{key:"Ctrl-t",run:vl},{key:"Ctrl-v",run:Rn}],Nl=[{key:"ArrowLeft",run:yi,shift:Mi,preventDefault:!0},{key:"Mod-ArrowLeft",mac:"Alt-ArrowLeft",run:jo,
shift:rl,preventDefault:!0},{mac:"Cmd-ArrowLeft",run:Qo,shift:hl,preventDefault:!0},{key:"ArrowRight",run:bi,shift:Bi,preventDefault:!0},{key:"Mod-ArrowRight",mac:"\
Alt-ArrowRight",run:qo,shift:il,preventDefault:!0},{mac:"Cmd-ArrowRight",run:Zo,shift:fl,preventDefault:!0},{key:"ArrowUp",run:wi,shift:Ti,preventDefault:!0},{mac:"\
Cmd-ArrowUp",run:ii,shift:oi},{mac:"Ctrl-ArrowUp",run:ti,shift:ni},{key:"ArrowDown",run:Ci,shift:Di,preventDefault:!0},{mac:"Cmd-ArrowDown",run:si,shift:li},{mac:"\
Ctrl-ArrowDown",run:Rn,shift:ri},{key:"PageUp",run:ti,shift:ni},{key:"PageDown",run:Rn,shift:ri},{key:"Home",run:Xo,shift:al,preventDefault:!0},{key:"Mod-Home",
run:ii,shift:oi},{key:"End",run:Jo,shift:ll,preventDefault:!0},{key:"Mod-End",run:si,shift:li},{key:"Enter",run:ai,shift:ai},{key:"Mod-a",run:dl},{key:"Backspac\
e",run:Fn,shift:Fn,preventDefault:!0},{key:"Delete",run:Ri,preventDefault:!0},{key:"Mod-Backspace",mac:"Alt-Backspace",run:Hi,preventDefault:!0},{key:"Mod-Delet\
e",mac:"Alt-Delete",run:bl,preventDefault:!0},{mac:"Mod-Backspace",run:Sl,preventDefault:!0},{mac:"Mod-Delete",run:wl,preventDefault:!0}].concat(Ol.map(n=>({mac:n.
key,run:n.run,shift:n.shift}))),$i=[{key:"Alt-ArrowLeft",mac:"Ctrl-ArrowLeft",run:Go,shift:sl},{key:"Alt-ArrowRight",mac:"Ctrl-ArrowRight",run:Ko,shift:ol},{key:"\
Alt-ArrowUp",run:Al},{key:"Shift-Alt-ArrowUp",run:Ml},{key:"Alt-ArrowDown",run:Ll},{key:"Shift-Alt-ArrowDown",run:Bl},{key:"Mod-Alt-ArrowUp",run:gl},{key:"Mod-A\
lt-ArrowDown",run:kl},{key:"Escape",run:yl},{key:"Mod-Enter",run:Tl},{key:"Alt-l",mac:"Ctrl-l",run:pl},{key:"Mod-i",run:ml,preventDefault:!0},{key:"Mod-[",run:_n},
{key:"Mod-]",run:Ht},{key:"Mod-Alt-\\",run:Dl},{key:"Shift-Mod-k",run:Il},{key:"Shift-Mod-\\",run:nl},{key:"Mod-/",run:Mo},{key:"Alt-A",mac:"Ctrl-A",run:Io},{key:"\
Ctrl-m",mac:"Shift-Alt-m",run:Pl}].concat(Nl);var A=fe(Ve(),1),U=fe(Ge(),1);var Wt=class{constructor(e,t,r,i){this.state=e,this.pos=t,this.explicit=r,this.view=i,this.abortListeners=[],this.abortOnDocChange=!1}tokenBefore(e){let t=ne(this.
state).resolveInner(this.pos,-1);for(;t&&e.indexOf(t.name)<0;)t=t.parent;return t?{from:t.from,to:this.pos,text:this.state.sliceDoc(t.from,this.pos),type:t.type}:
null}matchBefore(e){let t=this.state.doc.lineAt(this.pos),r=Math.max(t.from,this.pos-250),i=t.text.slice(r-t.from,this.pos-t.from),s=i.search(Ji(e,!1));return s<
0?null:{from:r+s,to:this.pos,text:i.slice(s)}}get aborted(){return this.abortListeners==null}addEventListener(e,t,r){e=="abort"&&this.abortListeners&&(this.abortListeners.
push(t),r&&r.onDocChange&&(this.abortOnDocChange=!0))}};function ji(n){let e=Object.keys(n).join(""),t=/\w/.test(e);return t&&(e=e.replace(/\w/g,"")),`[${t?"\\w":
""}${e.replace(/[^\w\s]/g,"\\$&")}]`}function Rl(n){let e=Object.create(null),t=Object.create(null);for(let{label:i}of n){e[i[0]]=!0;for(let s=1;s<i.length;s++)
t[i[s]]=!0}let r=ji(e)+ji(t)+"*$";return[new RegExp("^"+r),new RegExp(r)]}function Fl(n){let e=n.map(i=>typeof i=="string"?{label:i}:i),[t,r]=e.every(i=>/^\w+$/.
test(i.label))?[/\w*$/,/\w+$/]:Rl(e);return i=>{let s=i.matchBefore(r);return s||i.explicit?{from:s?s.from:i.pos,options:e,validFor:t}:null}}var Ut=class{constructor(e,t,r,i){this.completion=e,this.source=t,this.match=r,this.score=i}};function He(n){return n.selection.main.from}function Ji(n,e){var t;
let{source:r}=n,i=e&&r[0]!="^",s=r[r.length-1]!="$";return!i&&!s?n:new RegExp(`${i?"^":""}(?:${r})${s?"$":""}`,(t=n.flags)!==null&&t!==void 0?t:n.ignoreCase?"i":
"")}var Xi=A.Annotation.define();function Hl(n,e,t,r){let{main:i}=n.selection,s=t-i.from,o=r-i.from;return{...n.changeByRange(l=>{if(l!=i&&t!=r&&n.sliceDoc(l.from+
s,l.from+o)!=n.sliceDoc(t,r))return{range:l};let a=n.toText(e);return{changes:{from:l.from+s,to:r==i.from?l.to:l.from+o,insert:a},range:A.EditorSelection.cursor(
l.from+s+a.length)}}),scrollIntoView:!0,userEvent:"input.complete"}}var qi=new WeakMap;function zl(n){if(!Array.isArray(n))return n;let e=qi.get(n);return e||qi.
set(n,e=Fl(n)),e}var _t=A.StateEffect.define(),gt=A.StateEffect.define(),qn=class{constructor(e){this.pattern=e,this.chars=[],this.folded=[],this.any=[],this.precise=
[],this.byWord=[],this.score=0,this.matched=[];for(let t=0;t<e.length;){let r=(0,A.codePointAt)(e,t),i=(0,A.codePointSize)(r);this.chars.push(r);let s=e.slice(t,
t+i),o=s.toUpperCase();this.folded.push((0,A.codePointAt)(o==s?s.toLowerCase():o,0)),t+=i}this.astral=e.length!=this.chars.length}ret(e,t){return this.score=e,this.
matched=t,this}match(e){if(this.pattern.length==0)return this.ret(-100,[]);if(e.length<this.pattern.length)return null;let{chars:t,folded:r,any:i,precise:s,byWord:o}=this;
if(t.length==1){let L=(0,A.codePointAt)(e,0),T=(0,A.codePointSize)(L),_=T==e.length?0:-100;if(L!=t[0])if(L==r[0])_+=-200;else return null;return this.ret(_,[0,T])}
let l=e.indexOf(this.pattern);if(l==0)return this.ret(e.length==this.pattern.length?0:-100,[0,this.pattern.length]);let a=t.length,f=0;if(l<0){for(let L=0,T=Math.
min(e.length,200);L<T&&f<a;){let _=(0,A.codePointAt)(e,L);(_==t[f]||_==r[f])&&(i[f++]=L),L+=(0,A.codePointSize)(_)}if(f<a)return null}let h=0,c=0,u=!1,p=0,m=-1,
y=-1,V=/[a-z]/.test(e),P=!0;for(let L=0,T=Math.min(e.length,200),_=0;L<T&&c<a;){let v=(0,A.codePointAt)(e,L);l<0&&(h<a&&v==t[h]&&(s[h++]=L),p<a&&(v==t[p]||v==r[p]?
(p==0&&(m=L),y=L+1,p++):p=0));let M,x=v<255?v>=48&&v<=57||v>=97&&v<=122?2:v>=65&&v<=90?1:0:(M=(0,A.fromCodePoint)(v))!=M.toLowerCase()?1:M!=M.toUpperCase()?2:0;
(!L||x==1&&V||_==0&&x!=0)&&(t[c]==v||r[c]==v&&(u=!0)?o[c++]=L:o.length&&(P=!1)),_=x,L+=(0,A.codePointSize)(v)}return c==a&&o[0]==0&&P?this.result(-100+(u?-200:0),
o,e):p==a&&m==0?this.ret(-200-e.length+(y==e.length?0:-100),[0,y]):l>-1?this.ret(-700-e.length,[l,l+this.pattern.length]):p==a?this.ret(-900-e.length,[m,y]):c==
a?this.result(-100+(u?-200:0)+-700+(P?0:-1100),o,e):t.length==2?null:this.result((i[0]?-700:0)+-200+-1100,i,e)}result(e,t,r){let i=[],s=0;for(let o of t){let l=o+
(this.astral?(0,A.codePointSize)((0,A.codePointAt)(r,o)):1);s&&i[s-1]==o?i[s-1]=l:(i[s++]=o,i[s++]=l)}return this.ret(e-r.length,i)}},Vn=class{constructor(e){this.
pattern=e,this.matched=[],this.score=0,this.folded=e.toLowerCase()}match(e){if(e.length<this.pattern.length)return null;let t=e.slice(0,this.pattern.length),r=t==
this.pattern?0:t.toLowerCase()==this.folded?-200:null;return r==null?null:(this.matched=[0,t.length],this.score=r+(e.length==this.pattern.length?0:-100),this)}},
q=A.Facet.define({combine(n){return(0,A.combineConfig)(n,{activateOnTyping:!0,activateOnCompletion:()=>!1,activateOnTypingDelay:100,selectOnOpen:!0,override:null,
closeOnBlur:!0,maxRenderedOptions:100,defaultKeymap:!0,tooltipClass:()=>"",optionClass:()=>"",aboveCursor:!1,icons:!0,addToOptions:[],positionInfo:Wl,filterStrict:!1,
compareCompletions:(e,t)=>(e.sortText||e.label).localeCompare(t.sortText||t.label),interactionDelay:75,updateSyncTime:100},{defaultKeymap:(e,t)=>e&&t,closeOnBlur:(e,t)=>e&&
t,icons:(e,t)=>e&&t,tooltipClass:(e,t)=>r=>Vi(e(r),t(r)),optionClass:(e,t)=>r=>Vi(e(r),t(r)),addToOptions:(e,t)=>e.concat(t),filterStrict:(e,t)=>e||t})}});function Vi(n,e){
return n?e?n+" "+e:n:e}function Wl(n,e,t,r,i,s){let o=n.textDirection==U.Direction.RTL,l=o,a=!1,f="top",h,c,u=e.left-i.left,p=i.right-e.right,m=r.right-r.left,y=r.
bottom-r.top;if(l&&u<Math.min(m,p)?l=!1:!l&&p<Math.min(m,u)&&(l=!0),m<=(l?u:p))h=Math.max(i.top,Math.min(t.top,i.bottom-y))-e.top,c=Math.min(400,l?u:p);else{a=!0,
c=Math.min(400,(o?e.right:i.right-e.left)-30);let L=i.bottom-e.bottom;L>=y||L>e.top?h=t.bottom-e.top:(f="bottom",h=e.bottom-t.top)}let V=(e.bottom-e.top)/s.offsetHeight,
P=(e.right-e.left)/s.offsetWidth;return{style:`${f}: ${h/V}px; max-width: ${c/P}px`,class:"cm-completionInfo-"+(a?o?"left-narrow":"right-narrow":l?"left":"right")}}
var Qn=A.StateEffect.define();function Ul(n){let e=n.addToOptions.slice();return n.icons&&e.push({render(t){let r=document.createElement("div");return r.classList.
add("cm-completionIcon"),t.type&&r.classList.add(...t.type.split(/\s+/g).map(i=>"cm-completionIcon-"+i)),r.setAttribute("aria-hidden","true"),r},position:20}),e.
push({render(t,r,i,s){let o=document.createElement("span");o.className="cm-completionLabel";let l=t.displayLabel||t.label,a=0;for(let f=0;f<s.length;){let h=s[f++],
c=s[f++];h>a&&o.appendChild(document.createTextNode(l.slice(a,h)));let u=o.appendChild(document.createElement("span"));u.appendChild(document.createTextNode(l.slice(
h,c))),u.className="cm-completionMatchedText",a=c}return a<l.length&&o.appendChild(document.createTextNode(l.slice(a))),o},position:50},{render(t){if(!t.detail)
return null;let r=document.createElement("span");return r.className="cm-completionDetail",r.textContent=t.detail,r},position:80}),e.sort((t,r)=>t.position-r.position).
map(t=>t.render)}function $n(n,e,t){if(n<=t)return{from:0,to:n};if(e<0&&(e=0),e<=n>>1){let i=Math.floor(e/t);return{from:i*t,to:(i+1)*t}}let r=Math.ceil((n-e)/t);
return{from:n-r*t,to:n-(r-1)*t}}var Gn=class{constructor(e,t,r){this.view=e,this.stateField=t,this.applyCompletion=r,this.info=null,this.infoDestroy=null,this.placeInfoReq=
{read:()=>this.measureInfo(),write:a=>this.placeInfo(a),key:this},this.space=null,this.currentClass="";let i=e.state.field(t),{options:s,selected:o}=i.open,l=e.
state.facet(q);this.optionContent=Ul(l),this.optionClass=l.optionClass,this.tooltipClass=l.tooltipClass,this.range=$n(s.length,o,l.maxRenderedOptions),this.dom=
document.createElement("div"),this.dom.className="cm-tooltip-autocomplete",this.updateTooltipClass(e.state),this.dom.addEventListener("mousedown",a=>{let{options:f}=e.
state.field(t).open;for(let h=a.target,c;h&&h!=this.dom;h=h.parentNode)if(h.nodeName=="LI"&&(c=/-(\d+)$/.exec(h.id))&&+c[1]<f.length){this.applyCompletion(e,f[+c[1]]),
a.preventDefault();return}if(a.target==this.list){let h=this.list.classList.contains("cm-completionListIncompleteTop")&&a.clientY<this.list.firstChild.getBoundingClientRect().
top?this.range.from-1:this.list.classList.contains("cm-completionListIncompleteBottom")&&a.clientY>this.list.lastChild.getBoundingClientRect().bottom?this.range.
to:null;h!=null&&(e.dispatch({effects:Qn.of(h)}),a.preventDefault())}}),this.dom.addEventListener("focusout",a=>{let f=e.state.field(this.stateField,!1);f&&f.tooltip&&
e.state.facet(q).closeOnBlur&&a.relatedTarget!=e.contentDOM&&e.dispatch({effects:gt.of(null)})}),this.showOptions(s,i.id)}mount(){this.updateSel()}showOptions(e,t){
this.list&&this.list.remove(),this.list=this.dom.appendChild(this.createListBox(e,t,this.range)),this.list.addEventListener("scroll",()=>{this.info&&this.view.requestMeasure(
this.placeInfoReq)})}update(e){var t;let r=e.state.field(this.stateField),i=e.startState.field(this.stateField);if(this.updateTooltipClass(e.state),r!=i){let{options:s,
selected:o,disabled:l}=r.open;(!i.open||i.open.options!=s)&&(this.range=$n(s.length,o,e.state.facet(q).maxRenderedOptions),this.showOptions(s,r.id)),this.updateSel(),
l!=((t=i.open)===null||t===void 0?void 0:t.disabled)&&this.dom.classList.toggle("cm-tooltip-autocomplete-disabled",!!l)}}updateTooltipClass(e){let t=this.tooltipClass(
e);if(t!=this.currentClass){for(let r of this.currentClass.split(" "))r&&this.dom.classList.remove(r);for(let r of t.split(" "))r&&this.dom.classList.add(r);this.
currentClass=t}}positioned(e){this.space=e,this.info&&this.view.requestMeasure(this.placeInfoReq)}updateSel(){let e=this.view.state.field(this.stateField),t=e.open;
(t.selected>-1&&t.selected<this.range.from||t.selected>=this.range.to)&&(this.range=$n(t.options.length,t.selected,this.view.state.facet(q).maxRenderedOptions),
this.showOptions(t.options,e.id));let r=this.updateSelectedOption(t.selected);if(r){this.destroyInfo();let{completion:i}=t.options[t.selected],{info:s}=i;if(!s)
return;let o=typeof s=="string"?document.createTextNode(s):s(i);if(!o)return;"then"in o?o.then(l=>{l&&this.view.state.field(this.stateField,!1)==e&&this.addInfoPane(
l,i)}).catch(l=>(0,U.logException)(this.view.state,l,"completion info")):(this.addInfoPane(o,i),r.setAttribute("aria-describedby",this.info.id))}}addInfoPane(e,t){
this.destroyInfo();let r=this.info=document.createElement("div");if(r.className="cm-tooltip cm-completionInfo",r.id="cm-completionInfo-"+Math.floor(Math.random()*
65535).toString(16),e.nodeType!=null)r.appendChild(e),this.infoDestroy=null;else{let{dom:i,destroy:s}=e;r.appendChild(i),this.infoDestroy=s||null}this.dom.appendChild(
r),this.view.requestMeasure(this.placeInfoReq)}updateSelectedOption(e){let t=null;for(let r=this.list.firstChild,i=this.range.from;r;r=r.nextSibling,i++)r.nodeName!=
"LI"||!r.id?i--:i==e?r.hasAttribute("aria-selected")||(r.setAttribute("aria-selected","true"),t=r):r.hasAttribute("aria-selected")&&(r.removeAttribute("aria-sel\
ected"),r.removeAttribute("aria-describedby"));return t&&$l(this.list,t),t}measureInfo(){let e=this.dom.querySelector("[aria-selected]");if(!e||!this.info)return null;
let t=this.dom.getBoundingClientRect(),r=this.info.getBoundingClientRect(),i=e.getBoundingClientRect(),s=this.space;if(!s){let o=this.dom.ownerDocument.documentElement;
s={left:0,top:0,right:o.clientWidth,bottom:o.clientHeight}}return i.top>Math.min(s.bottom,t.bottom)-10||i.bottom<Math.max(s.top,t.top)+10?null:this.view.state.facet(
q).positionInfo(this.view,t,i,r,s,this.dom)}placeInfo(e){this.info&&(e?(e.style&&(this.info.style.cssText=e.style),this.info.className="cm-tooltip cm-completion\
Info "+(e.class||"")):this.info.style.cssText="top: -1e6px")}createListBox(e,t,r){let i=document.createElement("ul");i.id=t,i.setAttribute("role","listbox"),i.setAttribute(
"aria-expanded","true"),i.setAttribute("aria-label",this.view.state.phrase("Completions")),i.addEventListener("mousedown",o=>{o.target==i&&o.preventDefault()});
let s=null;for(let o=r.from;o<r.to;o++){let{completion:l,match:a}=e[o],{section:f}=l;if(f){let u=typeof f=="string"?f:f.name;if(u!=s&&(o>r.from||r.from==0))if(s=
u,typeof f!="string"&&f.header)i.appendChild(f.header(f));else{let p=i.appendChild(document.createElement("completion-section"));p.textContent=u}}let h=i.appendChild(
document.createElement("li"));h.id=t+"-"+o,h.setAttribute("role","option");let c=this.optionClass(l);c&&(h.className=c);for(let u of this.optionContent){let p=u(
l,this.view.state,this.view,a);p&&h.appendChild(p)}}return r.from&&i.classList.add("cm-completionListIncompleteTop"),r.to<e.length&&i.classList.add("cm-completi\
onListIncompleteBottom"),i}destroyInfo(){this.info&&(this.infoDestroy&&this.infoDestroy(),this.info.remove(),this.info=null)}destroy(){this.destroyInfo()}};function _l(n,e){
return t=>new Gn(t,n,e)}function $l(n,e){let t=n.getBoundingClientRect(),r=e.getBoundingClientRect(),i=t.height/n.offsetHeight;r.top<t.top?n.scrollTop-=(t.top-r.
top)/i:r.bottom>t.bottom&&(n.scrollTop+=(r.bottom-t.bottom)/i)}function Gi(n){return(n.boost||0)*100+(n.apply?10:0)+(n.info?5:0)+(n.type?1:0)}function jl(n,e){let t=[],
r=null,i=null,s=h=>{t.push(h);let{section:c}=h.completion;if(c){r||(r=[]);let u=typeof c=="string"?c:c.name;r.some(p=>p.name==u)||r.push(typeof c=="string"?{name:u}:
c)}},o=e.facet(q);for(let h of n)if(h.hasResult()){let c=h.result.getMatch;if(h.result.filter===!1)for(let u of h.result.options)s(new Ut(u,h.source,c?c(u):[],1e9-
t.length));else{let u=e.sliceDoc(h.from,h.to),p,m=o.filterStrict?new Vn(u):new qn(u);for(let y of h.result.options)if(p=m.match(y.label)){let V=y.displayLabel?c?
c(y,p.matched):[]:p.matched,P=p.score+(y.boost||0);if(s(new Ut(y,h.source,V,P)),typeof y.section=="object"&&y.section.rank==="dynamic"){let{name:L}=y.section;i||
(i=Object.create(null)),i[L]=Math.max(P,i[L]||-1e9)}}}}if(r){let h=Object.create(null),c=0,u=(p,m)=>(p.rank==="dynamic"&&m.rank==="dynamic"?i[m.name]-i[p.name]:
0)||(typeof p.rank=="number"?p.rank:1e9)-(typeof m.rank=="number"?m.rank:1e9)||(p.name<m.name?-1:1);for(let p of r.sort(u))c-=1e5,h[p.name]=c;for(let p of t){let{
section:m}=p.completion;m&&(p.score+=h[typeof m=="string"?m:m.name])}}let l=[],a=null,f=o.compareCompletions;for(let h of t.sort((c,u)=>u.score-c.score||f(c.completion,
u.completion))){let c=h.completion;!a||a.label!=c.label||a.detail!=c.detail||a.type!=null&&c.type!=null&&a.type!=c.type||a.apply!=c.apply||a.boost!=c.boost?l.push(
h):Gi(h.completion)>Gi(a)&&(l[l.length-1]=h),a=h.completion}return l}var Kn=class n{constructor(e,t,r,i,s,o){this.options=e,this.attrs=t,this.tooltip=r,this.timestamp=
i,this.selected=s,this.disabled=o}setSelected(e,t){return e==this.selected||e>=this.options.length?this:new n(this.options,Ki(t,e),this.tooltip,this.timestamp,e,
this.disabled)}static build(e,t,r,i,s,o){if(i&&!o&&e.some(f=>f.isPending))return i.setDisabled();let l=jl(e,t);if(!l.length)return i&&e.some(f=>f.isPending)?i.setDisabled():
null;let a=t.facet(q).selectOnOpen?0:-1;if(i&&i.selected!=a&&i.selected!=-1){let f=i.options[i.selected].completion;for(let h=0;h<l.length;h++)if(l[h].completion==
f){a=h;break}}return new n(l,Ki(r,a),{pos:e.reduce((f,h)=>h.hasResult()?Math.min(f,h.from):f,1e8),create:Xl,above:s.aboveCursor},i?i.timestamp:Date.now(),a,!1)}map(e){
return new n(this.options,this.attrs,{...this.tooltip,pos:e.mapPos(this.tooltip.pos)},this.timestamp,this.selected,this.disabled)}setDisabled(){return new n(this.
options,this.attrs,this.tooltip,this.timestamp,this.selected,!0)}},Jn=class n{constructor(e,t,r){this.active=e,this.id=t,this.open=r}static start(){return new n(
Kl,"cm-ac-"+Math.floor(Math.random()*2e6).toString(36),null)}update(e){let{state:t}=e,r=t.facet(q),s=(r.override||t.languageDataAt("autocomplete",He(t)).map(zl)).
map(a=>(this.active.find(h=>h.source==a)||new xe(a,this.active.some(h=>h.state!=0)?1:0)).update(e,r));s.length==this.active.length&&s.every((a,f)=>a==this.active[f])&&
(s=this.active);let o=this.open,l=e.effects.some(a=>a.is(Zn));o&&e.docChanged&&(o=o.map(e.changes)),e.selection||s.some(a=>a.hasResult()&&e.changes.touchesRange(
a.from,a.to))||!ql(s,this.active)||l?o=Kn.build(s,t,this.id,o,r,l):o&&o.disabled&&!s.some(a=>a.isPending)&&(o=null),!o&&s.every(a=>!a.isPending)&&s.some(a=>a.hasResult())&&
(s=s.map(a=>a.hasResult()?new xe(a.source,0):a));for(let a of e.effects)a.is(Qn)&&(o=o&&o.setSelected(a.value,this.id));return s==this.active&&o==this.open?this:
new n(s,this.id,o)}get tooltip(){return this.open?this.open.tooltip:null}get attrs(){return this.open?this.open.attrs:this.active.length?Vl:Gl}};function ql(n,e){
if(n==e)return!0;for(let t=0,r=0;;){for(;t<n.length&&!n[t].hasResult();)t++;for(;r<e.length&&!e[r].hasResult();)r++;let i=t==n.length,s=r==e.length;if(i||s)return i==
s;if(n[t++].result!=e[r++].result)return!1}}var Vl={"aria-autocomplete":"list"},Gl={};function Ki(n,e){let t={"aria-autocomplete":"list","aria-haspopup":"listbo\
x","aria-controls":n};return e>-1&&(t["aria-activedescendant"]=n+"-"+e),t}var Kl=[];function Qi(n,e){if(n.isUserEvent("input.complete")){let r=n.annotation(Xi);
if(r&&e.activateOnCompletion(r))return 12}let t=n.isUserEvent("input.type");return t&&e.activateOnTyping?5:t?1:n.isUserEvent("delete.backward")?2:n.selection?8:
n.docChanged?16:0}var xe=class n{constructor(e,t,r=!1){this.source=e,this.state=t,this.explicit=r}hasResult(){return!1}get isPending(){return this.state==1}update(e,t){
let r=Qi(e,t),i=this;(r&8||r&16&&this.touches(e))&&(i=new n(i.source,0)),r&4&&i.state==0&&(i=new n(this.source,1)),i=i.updateFor(e,r);for(let s of e.effects)if(s.
is(_t))i=new n(i.source,1,s.value);else if(s.is(gt))i=new n(i.source,0);else if(s.is(Zn))for(let o of s.value)o.source==i.source&&(i=o);return i}updateFor(e,t){
return this.map(e.changes)}map(e){return this}touches(e){return e.changes.touchesRange(He(e.state))}},$t=class n extends xe{constructor(e,t,r,i,s,o){super(e,3,t),
this.limit=r,this.result=i,this.from=s,this.to=o}hasResult(){return!0}updateFor(e,t){var r;if(!(t&3))return this.map(e.changes);let i=this.result;i.map&&!e.changes.
empty&&(i=i.map(i,e.changes));let s=e.changes.mapPos(this.from),o=e.changes.mapPos(this.to,1),l=He(e.state);if(l>o||!i||t&2&&(He(e.startState)==this.from||l<this.
limit))return new xe(this.source,t&4?1:0);let a=e.changes.mapPos(this.limit);return Jl(i.validFor,e.state,s,o)?new n(this.source,this.explicit,a,i,s,o):i.update&&
(i=i.update(i,s,o,new Wt(e.state,l,!1)))?new n(this.source,this.explicit,a,i,i.from,(r=i.to)!==null&&r!==void 0?r:He(e.state)):new xe(this.source,1,this.explicit)}map(e){
if(e.empty)return this;let t=this.result.map?this.result.map(this.result,e):this.result;return t?new n(this.source,this.explicit,e.mapPos(this.limit),t,e.mapPos(
this.from),e.mapPos(this.to,1)):new xe(this.source,0)}touches(e){return e.changes.touchesRange(this.from,this.to)}};function Jl(n,e,t,r){if(!n)return!1;let i=e.
sliceDoc(t,r);return typeof n=="function"?n(i,t,r,e):Ji(n,!0).test(i)}var Zn=A.StateEffect.define({map(n,e){return n.map(t=>t.map(e))}}),Q=A.StateField.define({
create(){return Jn.start()},update(n,e){return n.update(e)},provide:n=>[U.showTooltip.from(n,e=>e.tooltip),U.EditorView.contentAttributes.from(n,e=>e.attrs)]});
function Yn(n,e){let t=e.completion.apply||e.completion.label,r=n.state.field(Q).active.find(i=>i.source==e.source);return r instanceof $t?(typeof t=="string"?n.
dispatch({...Hl(n.state,t,r.from,r.to),annotations:Xi.of(e.completion)}):t(n,e.completion,r.from,r.to),!0):!1}var Xl=_l(Q,Yn);function zt(n,e="option"){return t=>{
let r=t.state.field(Q,!1);if(!r||!r.open||r.open.disabled||Date.now()-r.open.timestamp<t.state.facet(q).interactionDelay)return!1;let i=1,s;e=="page"&&(s=(0,U.getTooltip)(
t,r.open.tooltip))&&(i=Math.max(2,Math.floor(s.dom.offsetHeight/s.dom.querySelector("li").offsetHeight)-1));let{length:o}=r.open.options,l=r.open.selected>-1?r.
open.selected+i*(n?1:-1):n?0:o-1;return l<0?l=e=="page"?0:o-1:l>=o&&(l=e=="page"?o-1:0),t.dispatch({effects:Qn.of(l)}),!0}}var Ql=n=>{let e=n.state.field(Q,!1);
return n.state.readOnly||!e||!e.open||e.open.selected<0||e.open.disabled||Date.now()-e.open.timestamp<n.state.facet(q).interactionDelay?!1:Yn(n,e.open.options[e.
open.selected])},jn=n=>n.state.field(Q,!1)?(n.dispatch({effects:_t.of(!0)}),!0):!1,Zl=n=>{let e=n.state.field(Q,!1);return!e||!e.active.some(t=>t.state!=0)?!1:(n.
dispatch({effects:gt.of(null)}),!0)},Xn=class{constructor(e,t){this.active=e,this.context=t,this.time=Date.now(),this.updates=[],this.done=void 0}},Yl=50,ea=1e3,
ta=U.ViewPlugin.fromClass(class{constructor(n){this.view=n,this.debounceUpdate=-1,this.running=[],this.debounceAccept=-1,this.pendingStart=!1,this.composing=0;for(let e of n.
state.field(Q).active)e.isPending&&this.startQuery(e)}update(n){let e=n.state.field(Q),t=n.state.facet(q);if(!n.selectionSet&&!n.docChanged&&n.startState.field(
Q)==e)return;let r=n.transactions.some(s=>{let o=Qi(s,t);return o&8||(s.selection||s.docChanged)&&!(o&3)});for(let s=0;s<this.running.length;s++){let o=this.running[s];
if(r||o.context.abortOnDocChange&&n.docChanged||o.updates.length+n.transactions.length>Yl&&Date.now()-o.time>ea){for(let l of o.context.abortListeners)try{l()}catch(a){
(0,U.logException)(this.view.state,a)}o.context.abortListeners=null,this.running.splice(s--,1)}else o.updates.push(...n.transactions)}this.debounceUpdate>-1&&clearTimeout(
this.debounceUpdate),n.transactions.some(s=>s.effects.some(o=>o.is(_t)))&&(this.pendingStart=!0);let i=this.pendingStart?50:t.activateOnTypingDelay;if(this.debounceUpdate=
e.active.some(s=>s.isPending&&!this.running.some(o=>o.active.source==s.source))?setTimeout(()=>this.startUpdate(),i):-1,this.composing!=0)for(let s of n.transactions)
s.isUserEvent("input.type")?this.composing=2:this.composing==2&&s.selection&&(this.composing=3)}startUpdate(){this.debounceUpdate=-1,this.pendingStart=!1;let{state:n}=this.
view,e=n.field(Q);for(let t of e.active)t.isPending&&!this.running.some(r=>r.active.source==t.source)&&this.startQuery(t);this.running.length&&e.open&&e.open.disabled&&
(this.debounceAccept=setTimeout(()=>this.accept(),this.view.state.facet(q).updateSyncTime))}startQuery(n){let{state:e}=this.view,t=He(e),r=new Wt(e,t,n.explicit,
this.view),i=new Xn(n,r);this.running.push(i),Promise.resolve(n.source(r)).then(s=>{i.context.aborted||(i.done=s||null,this.scheduleAccept())},s=>{this.view.dispatch(
{effects:gt.of(null)}),(0,U.logException)(this.view.state,s)})}scheduleAccept(){this.running.every(n=>n.done!==void 0)?this.accept():this.debounceAccept<0&&(this.
debounceAccept=setTimeout(()=>this.accept(),this.view.state.facet(q).updateSyncTime))}accept(){var n;this.debounceAccept>-1&&clearTimeout(this.debounceAccept),this.
debounceAccept=-1;let e=[],t=this.view.state.facet(q),r=this.view.state.field(Q);for(let i=0;i<this.running.length;i++){let s=this.running[i];if(s.done===void 0)
continue;if(this.running.splice(i--,1),s.done){let l=He(s.updates.length?s.updates[0].startState:this.view.state),a=Math.min(l,s.done.from+(s.active.explicit?0:
1)),f=new $t(s.active.source,s.active.explicit,a,s.done,s.done.from,(n=s.done.to)!==null&&n!==void 0?n:l);for(let h of s.updates)f=f.update(h,t);if(f.hasResult()){
e.push(f);continue}}let o=r.active.find(l=>l.source==s.active.source);if(o&&o.isPending)if(s.done==null){let l=new xe(s.active.source,0);for(let a of s.updates)
l=l.update(a,t);l.isPending||e.push(l)}else this.startQuery(o)}(e.length||r.open&&r.open.disabled)&&this.view.dispatch({effects:Zn.of(e)})}},{eventHandlers:{blur(n){
let e=this.view.state.field(Q,!1);if(e&&e.tooltip&&this.view.state.facet(q).closeOnBlur){let t=e.open&&(0,U.getTooltip)(this.view,e.open.tooltip);(!t||!t.dom.contains(
n.relatedTarget))&&setTimeout(()=>this.view.dispatch({effects:gt.of(null)}),10)}},compositionstart(){this.composing=1},compositionend(){this.composing==3&&setTimeout(
()=>this.view.dispatch({effects:_t.of(!1)}),20),this.composing=0}}}),na=typeof navigator=="object"&&/Win/.test(navigator.platform),ra=A.Prec.highest(U.EditorView.
domEventHandlers({keydown(n,e){let t=e.state.field(Q,!1);if(!t||!t.open||t.open.disabled||t.open.selected<0||!n.key||n.key.length>1||n.ctrlKey&&!(na&&n.altKey)||
n.metaKey)return!1;let r=t.open.options[t.open.selected],i=t.active.find(o=>o.source==r.source),s=r.completion.commitCharacters||i.result.commitCharacters;return s&&
s.indexOf(n.key)>-1&&Yn(e,r),!1}})),ia=U.EditorView.baseTheme({".cm-tooltip.cm-tooltip-autocomplete":{"& > ul":{fontFamily:"monospace",whiteSpace:"nowrap",overflow:"\
hidden auto",maxWidth_fallback:"700px",maxWidth:"min(700px, 95vw)",minWidth:"250px",maxHeight:"10em",height:"100%",listStyle:"none",margin:0,padding:0,"& > li, \
& > completion-section":{padding:"1px 3px",lineHeight:1.2},"& > li":{overflowX:"hidden",textOverflow:"ellipsis",cursor:"pointer"},"& > completion-section":{display:"\
list-item",borderBottom:"1px solid silver",paddingLeft:"0.5em",opacity:.7}}},"&light .cm-tooltip-autocomplete ul li[aria-selected]":{background:"#17c",color:"wh\
ite"},"&light .cm-tooltip-autocomplete-disabled ul li[aria-selected]":{background:"#777"},"&dark .cm-tooltip-autocomplete ul li[aria-selected]":{background:"#34\
7",color:"white"},"&dark .cm-tooltip-autocomplete-disabled ul li[aria-selected]":{background:"#444"},".cm-completionListIncompleteTop:before, .cm-completionList\
IncompleteBottom:after":{content:'"···"',opacity:.5,display:"block",textAlign:"center",cursor:"pointer"},".cm-tooltip.cm-completionInfo":{position:"absolute",
padding:"3px 9px",width:"max-content",maxWidth:"400px",boxSizing:"border-box",whiteSpace:"pre-line"},".cm-completionInfo.cm-completionInfo-left":{right:"100%"},
".cm-completionInfo.cm-completionInfo-right":{left:"100%"},".cm-completionInfo.cm-completionInfo-left-narrow":{right:"30px"},".cm-completionInfo.cm-completionIn\
fo-right-narrow":{left:"30px"},"&light .cm-snippetField":{backgroundColor:"#00000022"},"&dark .cm-snippetField":{backgroundColor:"#ffffff22"},".cm-snippetFieldP\
osition":{verticalAlign:"text-top",width:0,height:"1.15em",display:"inline-block",margin:"0 -0.7px -.7em",borderLeft:"1.4px dotted #888"},".cm-completionMatched\
Text":{textDecoration:"underline"},".cm-completionDetail":{marginLeft:"0.5em",fontStyle:"italic"},".cm-completionIcon":{fontSize:"90%",width:".8em",display:"inl\
ine-block",textAlign:"center",paddingRight:".6em",opacity:"0.6",boxSizing:"content-box"},".cm-completionIcon-function, .cm-completionIcon-method":{"&:after":{content:"\
'ƒ'"}},".cm-completionIcon-class":{"&:after":{content:"'○'"}},".cm-completionIcon-interface":{"&:after":{content:"'◌'"}},".cm-completionIcon-variable":{"&:\
after":{content:"'𝑥'"}},".cm-completionIcon-constant":{"&:after":{content:"'𝐶'"}},".cm-completionIcon-type":{"&:after":{content:"'𝑡'"}},".cm-completion\
Icon-enum":{"&:after":{content:"'∪'"}},".cm-completionIcon-property":{"&:after":{content:"'□'"}},".cm-completionIcon-keyword":{"&:after":{content:"'🔑︎'"}},
".cm-completionIcon-namespace":{"&:after":{content:"'▢'"}},".cm-completionIcon-text":{"&:after":{content:"'abc'",fontSize:"50%",verticalAlign:"middle"}}});var Zi=new class extends A.RangeValue{};Zi.startSide=1;Zi.endSide=-1;var nh=typeof navigator=="object"&&/Android\b/.test(navigator.userAgent);function Yi(n={}){return[ra,Q,q.of(n),ta,oa,ia]}var sa=[{key:"Ctrl-Space",run:jn},{mac:"Alt-`",run:jn},{mac:"Alt-i",run:jn},{key:"Escape",run:Zl},{key:"ArrowDow\
n",run:zt(!0)},{key:"ArrowUp",run:zt(!1)},{key:"PageDown",run:zt(!0,"page")},{key:"PageUp",run:zt(!1,"page")},{key:"Enter",run:Ql}],oa=A.Prec.highest(U.keymap.computeN(
[q],n=>n.facet(q).defaultKeymap?[sa]:[]));var R=fe(Ge(),1),S=fe(Ve(),1);function Z(){var n=arguments[0];typeof n=="string"&&(n=document.createElement(n));var e=1,t=arguments[1];if(t&&typeof t=="object"&&t.nodeType==null&&!Array.isArray(
t)){for(var r in t)if(Object.prototype.hasOwnProperty.call(t,r)){var i=t[r];typeof i=="string"?n.setAttribute(r,i):i!=null&&(n[r]=i)}e++}for(;e<arguments.length;e++)
es(n,arguments[e]);return n}function es(n,e){if(typeof e=="string")n.appendChild(document.createTextNode(e));else if(e!=null)if(e.nodeType!=null)n.appendChild(e);else if(Array.
isArray(e))for(var t=0;t<e.length;t++)es(n,e[t]);else throw new RangeError("Unsupported child node: "+e)}var ts=typeof String.prototype.normalize=="function"?n=>n.normalize("NFKD"):n=>n,ze=class{constructor(e,t,r=0,i=e.length,s,o){this.test=o,this.value={from:0,to:0,
precise:!1},this.done=!1,this.matches=[],this.buffer="",this.bufferPos=0,this.iter=e.iterRange(r,i),this.bufferStart=r,this.normalize=s?l=>s(ts(l)):ts,this.query=
this.normalize(t)}peek(){if(this.bufferPos==this.buffer.length){if(this.bufferStart+=this.buffer.length,this.iter.next(),this.iter.done)return-1;this.bufferPos=
0,this.buffer=this.iter.value}return(0,S.codePointAt)(this.buffer,this.bufferPos)}next(){for(;this.matches.length;)this.matches.pop();return this.nextOverlapping()}nextOverlapping(){
for(;;){let e=this.peek();if(e<0)return this.done=!0,this;let t=(0,S.fromCodePoint)(e),r=this.bufferStart+this.bufferPos;this.bufferPos+=(0,S.codePointSize)(e);
let i=this.normalize(t);if(i.length)for(let s=0,o=r,l=!0;;s++){let a=i.charCodeAt(s),f=this.match(a,o,l,this.bufferPos+this.bufferStart,s==i.length-1);if(f)return this.
value=f,this;if(s==i.length-1)break;l&&s<t.length&&t.charCodeAt(s)==a?o++:l=!1}}}match(e,t,r,i,s){let o=null;for(let l=0;l<this.matches.length;){let a=this.matches[l],
f=!1;this.query.charCodeAt(a.index)==e&&(a.index==this.query.length-1?o={from:a.from,to:i,precise:s&&a.precise}:(a.index++,f=!0)),f?l++:this.matches.splice(l,1)}
return this.query.charCodeAt(0)==e&&(this.query.length==1?o={from:t,to:i,precise:r&&s}:this.matches.push({from:t,index:1,precise:r})),o&&this.test&&!this.test(o.
from,o.to,this.buffer,this.bufferStart)&&(o=null),o}};typeof Symbol<"u"&&(ze.prototype[Symbol.iterator]=function(){return this});var rs={from:-1,to:-1,match:/.*/.
exec(""),precise:!0},or="gm"+(/x/.unicode==null?"":"u"),Vt=class{constructor(e,t,r,i=0,s=e.length){if(this.text=e,this.to=s,this.curLine="",this.done=!1,this.value=
rs,/\\[sWDnr]|\n|\r|\[\^/.test(t))return new Kt(e,t,r,i,s);this.re=new RegExp(t,or+(r?.ignoreCase?"i":"")),this.test=r?.test,this.iter=e.iter();let o=e.lineAt(i);
this.curLineStart=o.from,this.matchPos=Jt(e,i),this.getLine(this.curLineStart)}getLine(e){this.iter.next(e),this.iter.lineBreak?this.curLine="":(this.curLine=this.
iter.value,this.curLineStart+this.curLine.length>this.to&&(this.curLine=this.curLine.slice(0,this.to-this.curLineStart)),this.iter.next())}nextLine(){this.curLineStart=
this.curLineStart+this.curLine.length+1,this.curLineStart>this.to?this.curLine="":this.getLine(0)}next(){for(let e=this.matchPos-this.curLineStart;;){this.re.lastIndex=
e;let t=this.matchPos<=this.to&&this.re.exec(this.curLine);if(t){let r=this.curLineStart+t.index,i=r+t[0].length;if(this.matchPos=Jt(this.text,i+(r==i?1:0)),r==
this.curLineStart+this.curLine.length&&this.nextLine(),(r<i||r>this.value.to)&&(!this.test||this.test(r,i,t)))return this.value={from:r,to:i,precise:!0,match:t},
this;e=this.matchPos-this.curLineStart}else if(this.curLineStart+this.curLine.length<this.to)this.nextLine(),e=0;else return this.done=!0,this}}},er=new WeakMap,
Gt=class n{constructor(e,t){this.from=e,this.text=t}get to(){return this.from+this.text.length}static get(e,t,r){let i=er.get(e);if(!i||i.from>=r||i.to<=t){let l=new n(
t,e.sliceString(t,r));return er.set(e,l),l}if(i.from==t&&i.to==r)return i;let{text:s,from:o}=i;return o>t&&(s=e.sliceString(t,o)+s,o=t),i.to<r&&(s+=e.sliceString(
i.to,r)),er.set(e,new n(o,s)),new n(t,s.slice(t-o,r-o))}},Kt=class{constructor(e,t,r,i,s){this.text=e,this.to=s,this.done=!1,this.value=rs,this.matchPos=Jt(e,i),
this.re=new RegExp(t,or+(r?.ignoreCase?"i":"")),this.test=r?.test,this.flat=Gt.get(e,i,this.chunkEnd(i+5e3))}chunkEnd(e){return e>=this.to?this.to:this.text.lineAt(
e).to}next(){for(;;){let e=this.re.lastIndex=this.matchPos-this.flat.from,t=this.re.exec(this.flat.text);if(t&&!t[0]&&t.index==e&&(this.re.lastIndex=e+1,t=this.
re.exec(this.flat.text)),t){let r=this.flat.from+t.index,i=r+t[0].length;if(this.flat.to>=this.to||t.index+t[0].length<=this.flat.text.length-10){if(this.matchPos=
Jt(this.text,i+(r==i?1:0)),this.test&&!this.test(r,i,t))continue;return this.value={from:r,to:i,precise:!0,match:t},this}}if(this.flat.to==this.to)return this.done=
!0,this;this.flat=Gt.get(this.text,this.flat.from,this.chunkEnd(this.flat.from+this.flat.text.length*2))}}};typeof Symbol<"u"&&(Vt.prototype[Symbol.iterator]=Kt.
prototype[Symbol.iterator]=function(){return this});function la(n){try{return new RegExp(n,or),!0}catch{return!1}}function Jt(n,e){if(e>=n.length)return e;let t=n.
lineAt(e),r;for(;e<t.to&&(r=t.text.charCodeAt(e-t.from))>=56320&&r<57344;)e++;return e}var aa=n=>{let e=(0,R.getDialog)(n,"cm-goto-line");if(e){let o=e.dom.querySelector(
"input[type=text]");return o&&o.select(),!0}let{state:t}=n,r=String(t.doc.lineAt(n.state.selection.main.head).number),{close:i,result:s}=(0,R.showDialog)(n,{class:"\
cm-goto-line",label:t.phrase("Go to line"),input:{type:"text",name:"line",value:r},focus:!0,submitLabel:t.phrase("go")});return s.then(o=>{let l=o&&/^([+-])?(\d+)?(:\d+)?(%)?$/.
exec(o.elements.line.value);if(!l){n.dispatch({effects:i});return}let a=t.doc.lineAt(t.selection.main.head),[,f,h,c,u]=l,p=c?+c.slice(1):0,m=h?+h:a.number;if(h&&
u){let P=m/100;f&&(P=P*(f=="-"?-1:1)+a.number/t.doc.lines),m=Math.round(t.doc.lines*P)}else h&&f&&(m=m*(f=="-"?-1:1)+a.number);let y=t.doc.line(Math.max(1,Math.
min(t.doc.lines,m))),V=S.EditorSelection.cursor(y.from+Math.max(0,Math.min(p,y.length)));n.dispatch({effects:[i,R.EditorView.scrollIntoView(V.from,{y:"center"})],
selection:V})}),!0};var ha=({state:n,dispatch:e})=>{let{selection:t}=n,r=S.EditorSelection.create(t.ranges.map(i=>n.wordAt(i.head)||S.EditorSelection.cursor(i.head)),t.mainIndex);return r.
eq(t)?!1:(e(n.update({selection:r})),!0)};function fa(n,e){let{main:t,ranges:r}=n.selection,i=n.wordAt(t.head),s=i&&i.from==t.from&&i.to==t.to;for(let o=!1,l=new ze(
n.doc,e,r[r.length-1].to);;)if(l.next(),l.done){if(o)return null;l=new ze(n.doc,e,0,Math.max(0,r[r.length-1].from-1)),o=!0}else{if(o&&r.some(a=>a.from==l.value.
from))continue;if(s){let a=n.wordAt(l.value.from);if(!a||a.from!=l.value.from||a.to!=l.value.to)continue}return l.value}}var ca=({state:n,dispatch:e})=>{let{ranges:t}=n.
selection;if(t.some(s=>s.from===s.to))return ha({state:n,dispatch:e});let r=n.sliceDoc(t[0].from,t[0].to);if(n.selection.ranges.some(s=>n.sliceDoc(s.from,s.to)!=
r))return!1;let i=fa(n,r);return i?(e(n.update({selection:n.selection.addRange(S.EditorSelection.range(i.from,i.to),!1),effects:R.EditorView.scrollIntoView(i.to)})),
!0):!1},We=S.Facet.define({combine(n){return(0,S.combineConfig)(n,{top:!1,caseSensitive:!1,literal:!1,regexp:!1,wholeWord:!1,createPanel:e=>new ir(e),scrollToMatch:e=>R.EditorView.
scrollIntoView(e)})}});function is(n){return n?[We.of(n),sr]:sr}var Xt=class{constructor(e){this.search=e.search,this.caseSensitive=!!e.caseSensitive,this.literal=
!!e.literal,this.regexp=!!e.regexp,this.replace=e.replace||"",this.valid=!!this.search&&(!this.regexp||la(this.search)),this.unquoted=this.unquote(this.search),
this.wholeWord=!!e.wholeWord,this.test=e.test}unquote(e){return this.literal?e:e.replace(/\\([nrt\\])/g,(t,r)=>r=="n"?`
`:r=="r"?"\r":r=="t"?"	":"\\")}eq(e){return this.search==e.search&&this.replace==e.replace&&this.caseSensitive==e.caseSensitive&&this.regexp==e.regexp&&this.wholeWord==
e.wholeWord&&this.test==e.test}create(){return this.regexp?new nr(this):new tr(this)}getCursor(e,t=0,r){let i=e.doc?e:S.EditorState.create({doc:e});return r==null&&
(r=i.doc.length),this.regexp?et(this,i,t,r):Ye(this,i,t,r)}},Qt=class{constructor(e){this.spec=e}};function ua(n,e,t){return(r,i,s,o)=>{if(t&&!t(r,i,s,o))return!1;
let l=r>=o&&i<=o+s.length?s.slice(r-o,i-o):e.doc.sliceString(r,i);return n(l,e,r,i)}}function Ye(n,e,t,r){let i;return n.wholeWord&&(i=da(e.doc,e.charCategorizer(
e.selection.main.head))),n.test&&(i=ua(n.test,e,i)),new ze(e.doc,n.unquoted,t,r,n.caseSensitive?void 0:s=>s.toLowerCase(),i)}function da(n,e){return(t,r,i,s)=>((s>=
t||s+i.length<=r)&&(s=Math.max(0,t-2),i=n.sliceString(s,Math.min(n.length,r+2))),(e(Zt(i,t-s))!=S.CharCategory.Word||e(Yt(i,t-s))!=S.CharCategory.Word)&&(e(Yt(i,
r-s))!=S.CharCategory.Word||e(Zt(i,r-s))!=S.CharCategory.Word))}var tr=class extends Qt{constructor(e){super(e)}nextMatch(e,t,r){let i=Ye(this.spec,e,r,e.doc.length).
nextOverlapping();if(i.done){let s=Math.min(e.doc.length,t+this.spec.unquoted.length);i=Ye(this.spec,e,0,s).nextOverlapping()}return i.done||i.value.from==t&&i.
value.to==r?null:i.value}prevMatchInRange(e,t,r){for(let i=r;;){let s=Math.max(t,i-1e4-this.spec.unquoted.length),o=Ye(this.spec,e,s,i),l=null;for(;!o.nextOverlapping().
done;)l=o.value;if(l)return l;if(s==t)return null;i-=1e4}}prevMatch(e,t,r){let i=this.prevMatchInRange(e,0,t);return i||(i=this.prevMatchInRange(e,Math.max(0,r-
this.spec.unquoted.length),e.doc.length)),i&&(i.from!=t||i.to!=r)?i:null}getReplacement(e){return this.spec.unquote(this.spec.replace)}matchAll(e,t){let r=Ye(this.
spec,e,0,e.doc.length),i=[];for(;!r.next().done;){if(i.length>=t)return null;i.push(r.value)}return i}highlight(e,t,r,i){let s=Ye(this.spec,e,Math.max(0,t-this.
spec.unquoted.length),Math.min(r+this.spec.unquoted.length,e.doc.length));for(;!s.next().done;)i(s.value.from,s.value.to)}};function pa(n,e,t){return(r,i,s)=>(!t||
t(r,i,s))&&n(s[0],e,r,i)}function et(n,e,t,r){let i;return n.wholeWord&&(i=ma(e.charCategorizer(e.selection.main.head))),n.test&&(i=pa(n.test,e,i)),new Vt(e.doc,
n.search,{ignoreCase:!n.caseSensitive,test:i},t,r)}function Zt(n,e){return n.slice((0,S.findClusterBreak)(n,e,!1),e)}function Yt(n,e){return n.slice(e,(0,S.findClusterBreak)(
n,e))}function ma(n){return(e,t,r)=>!r[0].length||(n(Zt(r.input,r.index))!=S.CharCategory.Word||n(Yt(r.input,r.index))!=S.CharCategory.Word)&&(n(Yt(r.input,r.index+
r[0].length))!=S.CharCategory.Word||n(Zt(r.input,r.index+r[0].length))!=S.CharCategory.Word)}var nr=class extends Qt{nextMatch(e,t,r){let i=et(this.spec,e,r,e.doc.
length).next();return i.done&&(i=et(this.spec,e,0,t).next()),i.done?null:i.value}prevMatchInRange(e,t,r){for(let i=1;;i++){let s=Math.max(t,r-i*1e4),o=et(this.spec,
e,s,r),l=null;for(;!o.next().done;)l=o.value;if(l&&(s==t||l.from>s+10))return l;if(s==t)return null}}prevMatch(e,t,r){return this.prevMatchInRange(e,0,t)||this.
prevMatchInRange(e,r,e.doc.length)}getReplacement(e){return this.spec.unquote(this.spec.replace).replace(/\$([$&]|\d+)/g,(t,r)=>{if(r=="&")return e.match[0];if(r==
"$")return"$";for(let i=r.length;i>0;i--){let s=+r.slice(0,i);if(s>0&&s<e.match.length)return e.match[s]+r.slice(i)}return t})}matchAll(e,t){let r=et(this.spec,
e,0,e.doc.length),i=[];for(;!r.next().done;){if(i.length>=t)return null;i.push(r.value)}return i}highlight(e,t,r,i){let s=et(this.spec,e,Math.max(0,t-250),Math.
min(r+250,e.doc.length));for(;!s.next().done;)i(s.value.from,s.value.to)}},yt=S.StateEffect.define(),lr=S.StateEffect.define(),Be=S.StateField.define({create(n){
return new kt(rr(n).create(),null)},update(n,e){for(let t of e.effects)t.is(yt)?n=new kt(t.value.create(),n.panel):t.is(lr)&&(n=new kt(n.query,t.value?ar:null));
return n},provide:n=>R.showPanel.from(n,e=>e.panel)});var kt=class{constructor(e,t){this.query=e,this.panel=t}},ga=R.Decoration.mark({class:"cm-searchMatch"}),ka=R.Decoration.mark({class:"cm-searchMatch cm-searchMa\
tch-selected"}),ya=R.ViewPlugin.fromClass(class{constructor(n){this.view=n,this.decorations=this.highlight(n.state.field(Be))}update(n){let e=n.state.field(Be);
(e!=n.startState.field(Be)||n.docChanged||n.selectionSet||n.viewportChanged)&&(this.decorations=this.highlight(e))}highlight({query:n,panel:e}){if(!e||!n.spec.valid)
return R.Decoration.none;let{view:t}=this,r=new S.RangeSetBuilder;for(let i=0,s=t.visibleRanges,o=s.length;i<o;i++){let{from:l,to:a}=s[i];for(;i<o-1&&a>s[i+1].from-
500;)a=s[++i].to;n.highlight(t.state,l,a,(f,h)=>{let c=t.state.selection.ranges.some(u=>u.from==f&&u.to==h);r.add(f,h,c?ka:ga)})}return r.finish()}},{decorations:n=>n.
decorations});function bt(n){return e=>{let t=e.state.field(Be,!1);return t&&t.query.spec.valid?n(e,t):ls(e)}}var en=bt((n,{query:e})=>{let{to:t}=n.state.selection.
main,r=e.nextMatch(n.state,t,t);if(!r)return!1;let i=S.EditorSelection.single(r.from,r.to),s=n.state.facet(We);return n.dispatch({selection:i,effects:[hr(n,r),s.
scrollToMatch(i.main,n)],userEvent:"select.search"}),os(n),!0}),tn=bt((n,{query:e})=>{let{state:t}=n,{from:r}=t.selection.main,i=e.prevMatch(t,r,r);if(!i)return!1;
let s=S.EditorSelection.single(i.from,i.to),o=n.state.facet(We);return n.dispatch({selection:s,effects:[hr(n,i),o.scrollToMatch(s.main,n)],userEvent:"select.sea\
rch"}),os(n),!0}),ba=bt((n,{query:e})=>{let t=e.matchAll(n.state,1e3);return!t||!t.length?!1:(n.dispatch({selection:S.EditorSelection.create(t.map(r=>S.EditorSelection.
range(r.from,r.to))),userEvent:"select.search.matches"}),!0)}),xa=({state:n,dispatch:e})=>{let t=n.selection;if(t.ranges.length>1||t.main.empty)return!1;let{from:r,
to:i}=t.main,s=[],o=0;for(let l=new ze(n.doc,n.sliceDoc(r,i));!l.next().done;){if(s.length>1e3)return!1;l.value.from==r&&(o=s.length),s.push(S.EditorSelection.range(
l.value.from,l.value.to))}return e(n.update({selection:S.EditorSelection.create(s,o),userEvent:"select.search.matches"})),!0},ns=bt((n,{query:e})=>{let{state:t}=n,
{from:r,to:i}=t.selection.main;if(t.readOnly)return!1;let s=e.nextMatch(t,r,r);if(!s)return!1;let o=s,l=[],a,f,h=[];o.precise?o.from==r&&o.to==i&&(f=t.toText(e.
getReplacement(o)),l.push({from:o.from,to:o.to,insert:f}),o=e.nextMatch(t,o.from,o.to),h.push(R.EditorView.announce.of(t.phrase("replaced match on line $",t.doc.
lineAt(r).number)+"."))):o=e.nextMatch(t,o.from,o.to);let c=n.state.changes(l);return o&&(a=S.EditorSelection.single(o.from,o.to).map(c),h.push(hr(n,o)),h.push(
t.facet(We).scrollToMatch(a.main,n))),n.dispatch({changes:c,selection:a,effects:h,userEvent:"input.replace"}),!0}),Sa=bt((n,{query:e})=>{if(n.state.readOnly)return!1;
let t=[];for(let i of e.matchAll(n.state,1e9)){let{from:s,to:o,precise:l}=i;l&&t.push({from:s,to:o,insert:e.getReplacement(i)})}if(!t.length)return!1;let r=n.state.
phrase("replaced $ matches",t.length)+".";return n.dispatch({changes:t,effects:R.EditorView.announce.of(r),userEvent:"input.replace.all"}),!0});function ar(n){return n.
state.facet(We).createPanel(n)}function rr(n,e){var t,r,i,s,o;let l=n.selection.main,a=l.empty||l.to>l.from+100?"":n.sliceDoc(l.from,l.to);if(e&&!a)return e;let f=n.
facet(We);return new Xt({search:((t=e?.literal)!==null&&t!==void 0?t:f.literal)?a:a.replace(/\n/g,"\\n"),caseSensitive:(r=e?.caseSensitive)!==null&&r!==void 0?r:
f.caseSensitive,literal:(i=e?.literal)!==null&&i!==void 0?i:f.literal,regexp:(s=e?.regexp)!==null&&s!==void 0?s:f.regexp,wholeWord:(o=e?.wholeWord)!==null&&o!==
void 0?o:f.wholeWord})}function ss(n){let e=(0,R.getPanel)(n,ar);return e&&e.dom.querySelector("[main-field]")}function os(n){let e=ss(n);e&&e==n.root.activeElement&&
e.select()}var ls=n=>{let e=n.state.field(Be,!1);if(e&&e.panel){let t=ss(n);if(t&&t!=n.root.activeElement){let r=rr(n.state,e.query.spec);r.valid&&n.dispatch({effects:yt.
of(r)}),t.focus(),t.select()}}else n.dispatch({effects:[lr.of(!0),e?yt.of(rr(n.state,e.query.spec)):S.StateEffect.appendConfig.of(sr)]});return!0},as=n=>{let e=n.
state.field(Be,!1);if(!e||!e.panel)return!1;let t=(0,R.getPanel)(n,ar);return t&&t.dom.contains(n.root.activeElement)&&n.focus(),n.dispatch({effects:lr.of(!1)}),
!0},hs=[{key:"Mod-f",run:ls,scope:"editor search-panel"},{key:"F3",run:en,shift:tn,scope:"editor search-panel",preventDefault:!0},{key:"Mod-g",run:en,shift:tn,scope:"\
editor search-panel",preventDefault:!0},{key:"Escape",run:as,scope:"editor search-panel"},{key:"Mod-Shift-l",run:xa},{key:"Mod-Alt-g",run:aa},{key:"Mod-d",run:ca,
preventDefault:!0}],ir=class{constructor(e){this.view=e;let t=this.query=e.state.field(Be).query.spec;this.commit=this.commit.bind(this),this.searchField=Z("inp\
ut",{value:t.search,placeholder:re(e,"Find"),"aria-label":re(e,"Find"),class:"cm-textfield",name:"search",form:"","main-field":"true",onchange:this.commit,onkeyup:this.
commit}),this.replaceField=Z("input",{value:t.replace,placeholder:re(e,"Replace"),"aria-label":re(e,"Replace"),class:"cm-textfield",name:"replace",form:"",onchange:this.
commit,onkeyup:this.commit}),this.caseField=Z("input",{type:"checkbox",name:"case",form:"",checked:t.caseSensitive,onchange:this.commit}),this.reField=Z("input",
{type:"checkbox",name:"re",form:"",checked:t.regexp,onchange:this.commit}),this.wordField=Z("input",{type:"checkbox",name:"word",form:"",checked:t.wholeWord,onchange:this.
commit});function r(i,s,o){return Z("button",{class:"cm-button",name:i,onclick:s,type:"button"},o)}this.dom=Z("div",{onkeydown:i=>this.keydown(i),class:"cm-sear\
ch"},[this.searchField,r("next",()=>en(e),[re(e,"next")]),r("prev",()=>tn(e),[re(e,"previous")]),r("select",()=>ba(e),[re(e,"all")]),Z("label",null,[this.caseField,
re(e,"match case")]),Z("label",null,[this.reField,re(e,"regexp")]),Z("label",null,[this.wordField,re(e,"by word")]),...e.state.readOnly?[]:[Z("br"),this.replaceField,
r("replace",()=>ns(e),[re(e,"replace")]),r("replaceAll",()=>Sa(e),[re(e,"replace all")])],Z("button",{name:"close",onclick:()=>as(e),"aria-label":re(e,"close"),
type:"button"},["×"])])}commit(){let e=new Xt({search:this.searchField.value,caseSensitive:this.caseField.checked,regexp:this.reField.checked,wholeWord:this.wordField.
checked,replace:this.replaceField.value});e.eq(this.query)||(this.query=e,this.view.dispatch({effects:yt.of(e)}))}keydown(e){(0,R.runScopeHandlers)(this.view,e,
"search-panel")?e.preventDefault():e.keyCode==13&&e.target==this.searchField?(e.preventDefault(),(e.shiftKey?tn:en)(this.view)):e.keyCode==13&&e.target==this.replaceField&&
(e.preventDefault(),ns(this.view))}update(e){for(let t of e.transactions)for(let r of t.effects)r.is(yt)&&!r.value.eq(this.query)&&this.setQuery(r.value)}setQuery(e){
this.query=e,this.searchField.value=e.search,this.replaceField.value=e.replace,this.caseField.checked=e.caseSensitive,this.reField.checked=e.regexp,this.wordField.
checked=e.wholeWord}mount(){this.searchField.select()}get pos(){return 80}get top(){return this.view.state.facet(We).top}};function re(n,e){return n.state.phrase(
e)}var jt=30,qt=/[\s\.,:;?!]/;function hr(n,{from:e,to:t}){let r=n.state.doc.lineAt(e),i=n.state.doc.lineAt(t).to,s=Math.max(r.from,e-jt),o=Math.min(i,t+jt),l=n.
state.sliceDoc(s,o);if(s!=r.from){for(let a=0;a<jt;a++)if(!qt.test(l[a+1])&&qt.test(l[a])){l=l.slice(a);break}}if(o!=i){for(let a=l.length-1;a>l.length-jt;a--)if(!qt.
test(l[a-1])&&qt.test(l[a])){l=l.slice(0,a);break}}return R.EditorView.announce.of(`${n.state.phrase("current match")}. ${l} ${n.state.phrase("on line")} ${r.number}\
.`)}var wa=R.EditorView.baseTheme({".cm-panel.cm-search":{padding:"2px 6px 4px",position:"relative","& [name=close]":{position:"absolute",top:"0",right:"4px",backgroundColor:"\
inherit",border:"none",font:"inherit",padding:0,margin:0},"& input, & button, & label":{margin:".2em .6em .2em 0"},"& input[type=checkbox]":{marginRight:".2em"},
"& label":{fontSize:"80%",whiteSpace:"pre"}},"&light .cm-searchMatch":{backgroundColor:"#ffff0054"},"&dark .cm-searchMatch":{backgroundColor:"#00ffff8a"},"&ligh\
t .cm-searchMatch-selected":{backgroundColor:"#ff6a0054"},"&dark .cm-searchMatch-selected":{backgroundColor:"#ff00ff8a"}}),sr=[Be,S.Prec.low(ya),wa];var sn=class n{static create(e,t,r,i,s){let o=i+(i<<8)+e+(t<<4)|0;return new n(e,t,r,o,s,[],[])}constructor(e,t,r,i,s,o,l){this.type=e,this.value=t,this.from=r,
this.hash=i,this.end=s,this.children=o,this.positions=l,this.blank=!1,this.hashProp=[[C.contextHash,i]]}addChild(e,t){e.prop(C.contextHash)!=this.hash&&(e=new E(
e.type,e.children,e.positions,e.length,this.hashProp)),this.children.push(e),this.positions.push(t)}toTree(e,t=this.end){let r=this.children.length-1;return r>=
0&&(t=Math.max(t,this.positions[r]+this.children[r].length+this.from)),new E(e.types[this.type],this.children,this.positions,t-this.from).balance({makeTree:(i,s,o)=>new E(
j.none,i,s,o,this.hashProp)})}},g;(function(n){n[n.Document=1]="Document",n[n.CodeBlock=2]="CodeBlock",n[n.FencedCode=3]="FencedCode",n[n.Blockquote=4]="Blockqu\
ote",n[n.HorizontalRule=5]="HorizontalRule",n[n.BulletList=6]="BulletList",n[n.OrderedList=7]="OrderedList",n[n.ListItem=8]="ListItem",n[n.ATXHeading1=9]="ATXHe\
ading1",n[n.ATXHeading2=10]="ATXHeading2",n[n.ATXHeading3=11]="ATXHeading3",n[n.ATXHeading4=12]="ATXHeading4",n[n.ATXHeading5=13]="ATXHeading5",n[n.ATXHeading6=
14]="ATXHeading6",n[n.SetextHeading1=15]="SetextHeading1",n[n.SetextHeading2=16]="SetextHeading2",n[n.HTMLBlock=17]="HTMLBlock",n[n.LinkReference=18]="LinkRefer\
ence",n[n.Paragraph=19]="Paragraph",n[n.CommentBlock=20]="CommentBlock",n[n.ProcessingInstructionBlock=21]="ProcessingInstructionBlock",n[n.Escape=22]="Escape",
n[n.Entity=23]="Entity",n[n.HardBreak=24]="HardBreak",n[n.Emphasis=25]="Emphasis",n[n.StrongEmphasis=26]="StrongEmphasis",n[n.Link=27]="Link",n[n.Image=28]="Ima\
ge",n[n.InlineCode=29]="InlineCode",n[n.HTMLTag=30]="HTMLTag",n[n.Comment=31]="Comment",n[n.ProcessingInstruction=32]="ProcessingInstruction",n[n.Autolink=33]="\
Autolink",n[n.HeaderMark=34]="HeaderMark",n[n.QuoteMark=35]="QuoteMark",n[n.ListMark=36]="ListMark",n[n.LinkMark=37]="LinkMark",n[n.EmphasisMark=38]="EmphasisMa\
rk",n[n.CodeMark=39]="CodeMark",n[n.CodeText=40]="CodeText",n[n.CodeInfo=41]="CodeInfo",n[n.LinkTitle=42]="LinkTitle",n[n.LinkLabel=43]="LinkLabel",n[n.URL=44]=
"URL"})(g||(g={}));var ur=class{constructor(e,t){this.start=e,this.content=t,this.marks=[],this.parsers=[]}},dr=class{constructor(){this.text="",this.baseIndent=
0,this.basePos=0,this.depth=0,this.markers=[],this.pos=0,this.indent=0,this.next=-1}forward(){this.basePos>this.pos&&this.forwardInner()}forwardInner(){let e=this.
skipSpace(this.basePos);this.indent=this.countIndent(e,this.pos,this.indent),this.pos=e,this.next=e==this.text.length?-1:this.text.charCodeAt(e)}skipSpace(e){return St(
this.text,e)}reset(e){for(this.text=e,this.baseIndent=this.basePos=this.pos=this.indent=0,this.forwardInner(),this.depth=1;this.markers.length;)this.markers.pop()}moveBase(e){
this.basePos=e,this.baseIndent=this.countIndent(e,this.pos,this.indent)}moveBaseColumn(e){this.baseIndent=e,this.basePos=this.findColumn(e)}addMarker(e){this.markers.
push(e)}countIndent(e,t=0,r=0){for(let i=t;i<e;i++)r+=this.text.charCodeAt(i)==9?4-r%4:1;return r}findColumn(e){let t=0;for(let r=0;t<this.text.length&&r<e;t++)
r+=this.text.charCodeAt(t)==9?4-r%4:1;return t}scrub(){if(!this.baseIndent)return this.text;let e="";for(let t=0;t<this.basePos;t++)e+=" ";return e+this.text.slice(
this.basePos)}};function fs(n,e,t){if(t.pos==t.text.length||n!=e.block&&t.indent>=e.stack[t.depth+1].value+t.baseIndent)return!0;if(t.indent>=t.baseIndent+4)return!1;
let r=(n.type==g.OrderedList?Lr:Ar)(t,e,!1);return r>0&&(n.type!=g.BulletList||vr(t,e,!1)<0)&&t.text.charCodeAt(t.pos+r-1)==n.value}var Ss={[g.Blockquote](n,e,t){
return t.next!=62?!1:(t.markers.push(I(g.QuoteMark,e.lineStart+t.pos,e.lineStart+t.pos+1)),t.moveBase(t.pos+(Y(t.text.charCodeAt(t.pos+1))?2:1)),n.end=e.lineStart+
t.text.length,!0)},[g.ListItem](n,e,t){if(t.next<0){if(n.blank)return!1}else{if(t.indent<t.baseIndent+n.value)return!1;n.blank=!1}return t.moveBaseColumn(t.baseIndent+
n.value),!0},[g.OrderedList]:fs,[g.BulletList]:fs,[g.Document](){return!0}};function Y(n){return n==32||n==9||n==10||n==13}function St(n,e=0){for(;e<n.length&&Y(
n.charCodeAt(e));)e++;return e}function cs(n,e,t){for(;e>t&&Y(n.charCodeAt(e-1));)e--;return e}function ws(n){if(n.next!=96&&n.next!=126)return-1;let e=n.pos+1;
for(;e<n.text.length&&n.text.charCodeAt(e)==n.next;)e++;if(e<n.pos+3)return-1;if(n.next==96){for(let t=e;t<n.text.length;t++)if(n.text.charCodeAt(t)==96)return-1}
return e}function Cs(n){return n.next!=62?-1:n.text.charCodeAt(n.pos+1)==32?2:1}function vr(n,e,t){if(n.next!=42&&n.next!=45&&n.next!=95)return-1;let r=1;for(let i=n.
pos+1;i<n.text.length;i++){let s=n.text.charCodeAt(i);if(s==n.next)r++;else if(!Y(s))return-1}return t&&n.next==45&&Ls(n)>-1&&n.depth==e.stack.length&&e.parser.
leafBlockParsers.indexOf(Es.SetextHeading)>-1||r<3?-1:1}function vs(n,e){for(let t=n.stack.length-1;t>=0;t--)if(n.stack[t].type==e)return!0;return!1}function Ar(n,e,t){
return(n.next==45||n.next==43||n.next==42)&&(n.pos==n.text.length-1||Y(n.text.charCodeAt(n.pos+1)))&&(!t||vs(e,g.BulletList)||n.skipSpace(n.pos+2)<n.text.length)?
1:-1}function Lr(n,e,t){let r=n.pos,i=n.next;for(;i>=48&&i<=57;){r++;if(r==n.text.length)return-1;i=n.text.charCodeAt(r)}return r==n.pos||r>n.pos+9||i!=46&&i!=41||
r<n.text.length-1&&!Y(n.text.charCodeAt(r+1))||t&&!vs(e,g.OrderedList)&&(n.skipSpace(r+1)==n.text.length||r>n.pos+1||n.next!=49)?-1:r+1-n.pos}function As(n){if(n.
next!=35)return-1;let e=n.pos+1;for(;e<n.text.length&&n.text.charCodeAt(e)==35;)e++;if(e<n.text.length&&!Y(n.text.charCodeAt(e)))return-1;let t=e-n.pos;return t>
6?-1:t}function Ls(n){if(n.next!=45&&n.next!=61||n.indent>=n.baseIndent+4)return-1;let e=n.pos+1;for(;e<n.text.length&&n.text.charCodeAt(e)==n.next;)e++;let t=e;
for(;e<n.text.length&&Y(n.text.charCodeAt(e));)e++;return e==n.text.length?t:-1}var pr=/^[ \t]*$/,Ms=/-->/,Bs=/\?>/,mr=[[/^<(?:script|pre|style|textarea)(?:\s|>|$)/i,
/<\/(?:script|pre|style|textarea)>/i],[/^\s*<!--/,Ms],[/^\s*<\?/,Bs],[/^\s*<![A-Z]/,/>/],[/^\s*<!\[CDATA\[/,/\]\]>/],[/^\s*<\/?(?:address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h1|h2|h3|h4|h5|h6|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|section|source|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul)(?:\s|\/?>|$)/i,
pr],[/^\s*(?:<\/[a-z][\w-]*\s*>|<[a-z][\w-]*(\s+[a-z:_][\w-.]*(?:\s*=\s*(?:[^\s"'=<>`]+|'[^']*'|"[^"]*"))?)*\s*>)\s*$/i,pr]];function Is(n,e,t){if(n.next!=60)return-1;
let r=n.text.slice(n.pos);for(let i=0,s=mr.length-(t?1:0);i<s;i++)if(mr[i][0].test(r))return i;return-1}function us(n,e){let t=n.countIndent(e,n.pos,n.indent),r=n.
skipSpace(e),i=n.countIndent(r,e,t);return i>=t+5||r==n.text.length?t+1:i}function Ie(n,e,t){let r=n.length-1;r>=0&&n[r].to==e&&n[r].type==g.CodeText?n[r].to=t:
n.push(I(g.CodeText,e,t))}var nn={LinkReference:void 0,IndentedCode(n,e){let t=e.baseIndent+4;if(e.indent<t)return!1;let r=e.findColumn(t),i=n.lineStart+r,s=n.lineStart+
e.text.length,o=[],l=[];for(Ie(o,i,s);n.nextLine()&&e.depth>=n.stack.length;)if(e.pos==e.text.length){Ie(l,n.lineStart-1,n.lineStart);for(let a of e.markers)l.push(
a)}else{if(e.indent<t)break;{if(l.length){for(let f of l)f.type==g.CodeText?Ie(o,f.from,f.to):o.push(f);l=[]}Ie(o,n.lineStart-1,n.lineStart);for(let f of e.markers)
o.push(f);s=n.lineStart+e.text.length;let a=n.lineStart+e.findColumn(e.baseIndent+4);a<s&&Ie(o,a,s)}}return l.length&&(l=l.filter(a=>a.type!=g.CodeText),l.length&&
(e.markers=l.concat(e.markers))),n.addNode(n.buffer.writeElements(o,-i).finish(g.CodeBlock,s-i),i),!0},FencedCode(n,e){let t=ws(e);if(t<0)return!1;let r=n.lineStart+
e.pos,i=e.next,s=t-e.pos,o=e.skipSpace(t),l=cs(e.text,e.text.length,o),a=[I(g.CodeMark,r,r+s)];o<l&&a.push(I(g.CodeInfo,n.lineStart+o,n.lineStart+l));for(let f=!0,
h=!0,c=!1;n.nextLine()&&e.depth>=n.stack.length;f=!1){let u=e.pos;if(e.indent-e.baseIndent<4)for(;u<e.text.length&&e.text.charCodeAt(u)==i;)u++;if(u-e.pos>=s&&e.
skipSpace(u)==e.text.length){for(let p of e.markers)a.push(p);h&&c&&Ie(a,n.lineStart-1,n.lineStart),a.push(I(g.CodeMark,n.lineStart+e.pos,n.lineStart+u)),n.nextLine();
break}else{c=!0,f||(Ie(a,n.lineStart-1,n.lineStart),h=!1);for(let y of e.markers)a.push(y);let p=n.lineStart+e.basePos,m=n.lineStart+e.text.length;p<m&&(Ie(a,p,
m),h=!1)}}return n.addNode(n.buffer.writeElements(a,-r).finish(g.FencedCode,n.prevLineEnd()-r),r),!0},Blockquote(n,e){let t=Cs(e);return t<0?!1:(n.startContext(
g.Blockquote,e.pos),n.addNode(g.QuoteMark,n.lineStart+e.pos,n.lineStart+e.pos+1),e.moveBase(e.pos+t),null)},HorizontalRule(n,e){if(vr(e,n,!1)<0)return!1;let t=n.
lineStart+e.pos;return n.nextLine(),n.addNode(g.HorizontalRule,t),!0},BulletList(n,e){let t=Ar(e,n,!1);if(t<0)return!1;n.block.type!=g.BulletList&&n.startContext(
g.BulletList,e.basePos,e.next);let r=us(e,e.pos+1);return n.startContext(g.ListItem,e.basePos,r-e.baseIndent),n.addNode(g.ListMark,n.lineStart+e.pos,n.lineStart+
e.pos+t),e.moveBaseColumn(r),n.block.blank=e.basePos==e.text.length,null},OrderedList(n,e){let t=Lr(e,n,!1);if(t<0)return!1;n.block.type!=g.OrderedList&&n.startContext(
g.OrderedList,e.basePos,e.text.charCodeAt(e.pos+t-1));let r=us(e,e.pos+t);return n.startContext(g.ListItem,e.basePos,r-e.baseIndent),n.addNode(g.ListMark,n.lineStart+
e.pos,n.lineStart+e.pos+t),e.moveBaseColumn(r),n.block.blank=e.basePos==e.text.length,null},ATXHeading(n,e){let t=As(e);if(t<0)return!1;let r=e.pos,i=n.lineStart+
r,s=cs(e.text,e.text.length,r),o=s;for(;o>r&&e.text.charCodeAt(o-1)==e.next;)o--;(o==s||o==r||!Y(e.text.charCodeAt(o-1)))&&(o=e.text.length);let l=n.buffer.write(
g.HeaderMark,0,t).writeElements(n.parser.parseInline(e.text.slice(r+t+1,o),i+t+1),-i);o<e.text.length&&l.write(g.HeaderMark,o-r,s-r);let a=l.finish(g.ATXHeading1-
1+t,e.text.length-r);return n.nextLine(),n.addNode(a,i),!0},HTMLBlock(n,e){let t=Is(e,n,!1);if(t<0)return!1;let r=n.lineStart+e.pos,i=mr[t][1],s=[],o=i!=pr;for(;!i.
test(e.text)&&n.nextLine();){if(e.depth<n.stack.length){o=!1;break}for(let f of e.markers)s.push(f)}o&&n.nextLine();let l=i==Ms?g.CommentBlock:i==Bs?g.ProcessingInstructionBlock:
g.HTMLBlock,a=n.prevLineEnd();return n.addNode(n.buffer.writeElements(s,-r).finish(l,a-r),r),!0},SetextHeading:void 0},gr=class{constructor(e){this.stage=0,this.
elts=[],this.pos=0,this.start=e.start,this.advance(e.content)}nextLine(e,t,r){if(this.stage==-1)return!1;let i=r.content+`
`+t.scrub(),s=this.advance(i);return s>-1&&s<i.length?this.complete(e,r,s):!1}finish(e,t){return(this.stage==2||this.stage==3)&&St(t.content,this.pos)==t.content.
length?this.complete(e,t,t.content.length):!1}complete(e,t,r){return e.addLeafElement(t,I(g.LinkReference,this.start,this.start+r,this.elts)),!0}nextStage(e){return e?
(this.pos=e.to-this.start,this.elts.push(e),this.stage++,!0):(e===!1&&(this.stage=-1),!1)}advance(e){for(;;){if(this.stage==-1)return-1;if(this.stage==0){if(!this.
nextStage(Ns(e,this.pos,this.start,!0)))return-1;if(e.charCodeAt(this.pos)!=58)return this.stage=-1;this.elts.push(I(g.LinkMark,this.pos+this.start,this.pos+this.
start+1)),this.pos++}else if(this.stage==1){if(!this.nextStage(Ps(e,St(e,this.pos),this.start)))return-1}else if(this.stage==2){let t=St(e,this.pos),r=0;if(t>this.
pos){let i=Os(e,t,this.start);if(i){let s=fr(e,i.to-this.start);s>0&&(this.nextStage(i),r=s)}}return r||(r=fr(e,this.pos)),r>0&&r<e.length?r:-1}else return fr(e,
this.pos)}}};function fr(n,e){for(;e<n.length;e++){let t=n.charCodeAt(e);if(t==10)break;if(!Y(t))return-1}return e}var kr=class{nextLine(e,t,r){let i=t.depth<e.
stack.length?-1:Ls(t),s=t.next;if(i<0)return!1;let o=I(g.HeaderMark,e.lineStart+t.pos,e.lineStart+i);for(let l of t.markers)r.marks.push(l);return e.nextLine(),
e.addLeafElement(r,I(s==61?g.SetextHeading1:g.SetextHeading2,r.start,e.prevLineEnd(),[...e.parser.parseInline(r.content,r.start),o])),!0}finish(){return!1}},Es={
LinkReference(n,e){return e.content.charCodeAt(0)==91?new gr(e):null},SetextHeading(){return new kr}},Ca=[(n,e)=>As(e)>=0,(n,e)=>ws(e)>=0,(n,e)=>Cs(e)>=0,(n,e)=>Ar(
e,n,!0)>=0,(n,e)=>Lr(e,n,!0)>=0,(n,e)=>vr(e,n,!0)>=0,(n,e)=>Is(e,n,!0)>=0],va={text:"",end:0},yr=class{constructor(e,t,r,i){this.parser=e,this.input=t,this.ranges=
i,this.line=new dr,this.atEnd=!1,this.reusePlaceholders=new Map,this.stoppedAt=null,this.rangeI=0,this.to=i[i.length-1].to,this.lineStart=this.absoluteLineStart=
this.absoluteLineEnd=i[0].from,this.block=sn.create(g.Document,0,this.lineStart,0,0),this.stack=[this.block],this.fragments=r.length?new wr(r,t):null,this.readLine()}get parsedPos(){
return this.absoluteLineStart}advance(){if(this.stoppedAt!=null&&this.absoluteLineStart>this.stoppedAt)return this.finish();let{line:e}=this;for(;;){for(let r=0;;){
let i=e.depth<this.stack.length?this.stack[this.stack.length-1]:null;for(;r<e.markers.length&&(!i||e.markers[r].from<i.end);){let s=e.markers[r++];this.addNode(
s.type,s.from,s.to)}if(!i)break;this.finishContext()}if(e.pos<e.text.length)break;if(!this.nextLine())return this.finish()}if(this.fragments&&this.reuseFragment(
e.basePos))return null;e:for(;;){for(let r of this.parser.blockParsers)if(r){let i=r(this,e);if(i!=!1){if(i==!0)return null;e.forward();continue e}}break}if(e.pos==
e.text.length)return this.nextLine()?null:this.finish();let t=new ur(this.lineStart+e.pos,e.text.slice(e.pos));for(let r of this.parser.leafBlockParsers)if(r){let i=r(
this,t);i&&t.parsers.push(i)}e:for(;this.nextLine()&&e.pos!=e.text.length;){if(e.indent<e.baseIndent+4){for(let r of this.parser.endLeafBlock)if(r(this,e,t))break e}
for(let r of t.parsers)if(r.nextLine(this,e,t))return null;t.content+=`
`+e.scrub();for(let r of e.markers)t.marks.push(r)}return this.finishLeaf(t),null}stopAt(e){if(this.stoppedAt!=null&&this.stoppedAt<e)throw new RangeError("Can'\
t move stoppedAt forward");this.stoppedAt=e}reuseFragment(e){if(!this.fragments.moveTo(this.absoluteLineStart+e,this.absoluteLineStart)||!this.fragments.matches(
this.block.hash))return!1;let t=this.fragments.takeNodes(this);return t?(this.absoluteLineStart+=t,this.lineStart=Fs(this.absoluteLineStart,this.ranges),this.moveRangeI(),
this.absoluteLineStart<this.to?(this.lineStart++,this.absoluteLineStart++,this.readLine()):(this.atEnd=!0,this.readLine()),!0):!1}get depth(){return this.stack.
length}parentType(e=this.depth-1){return this.parser.nodeSet.types[this.stack[e].type]}nextLine(){return this.lineStart+=this.line.text.length,this.absoluteLineEnd>=
this.to?(this.absoluteLineStart=this.absoluteLineEnd,this.atEnd=!0,this.readLine(),!1):(this.lineStart++,this.absoluteLineStart=this.absoluteLineEnd+1,this.moveRangeI(),
this.readLine(),!0)}peekLine(){return this.scanLine(this.absoluteLineEnd+1).text}moveRangeI(){for(;this.rangeI<this.ranges.length-1&&this.absoluteLineStart>=this.
ranges[this.rangeI].to;)this.rangeI++,this.absoluteLineStart=Math.max(this.absoluteLineStart,this.ranges[this.rangeI].from)}scanLine(e){let t=va;if(t.end=e,e>=this.
to)t.text="";else if(t.text=this.lineChunkAt(e),t.end+=t.text.length,this.ranges.length>1){let r=this.absoluteLineStart,i=this.rangeI;for(;this.ranges[i].to<t.end;){
i++;let s=this.ranges[i].from,o=this.lineChunkAt(s);t.end=s+o.length,t.text=t.text.slice(0,this.ranges[i-1].to-r)+o,r=t.end-t.text.length}}return t}readLine(){let{
line:e}=this,{text:t,end:r}=this.scanLine(this.absoluteLineStart);for(this.absoluteLineEnd=r,e.reset(t);e.depth<this.stack.length;e.depth++){let i=this.stack[e.
depth],s=this.parser.skipContextMarkup[i.type];if(!s)throw new Error("Unhandled block context "+g[i.type]);let o=this.line.markers.length;if(!s(i,this,e)){this.
line.markers.length>o&&(i.end=this.line.markers[this.line.markers.length-1].to),e.forward();break}e.forward()}}lineChunkAt(e){let t=this.input.chunk(e),r;if(this.
input.lineChunks)r=t==`
`?"":t;else{let i=t.indexOf(`
`);r=i<0?t:t.slice(0,i)}return e+r.length>this.to?r.slice(0,this.to-e):r}prevLineEnd(){return this.atEnd?this.lineStart:this.lineStart-1}startContext(e,t,r=0){this.
block=sn.create(e,r,this.lineStart+t,this.block.hash,this.lineStart+this.line.text.length),this.stack.push(this.block)}startComposite(e,t,r=0){this.startContext(
this.parser.getNodeType(e),t,r)}addNode(e,t,r){typeof e=="number"&&(e=new E(this.parser.nodeSet.types[e],tt,tt,(r??this.prevLineEnd())-t)),this.block.addChild(e,
t-this.block.from)}addElement(e){this.block.addChild(e.toTree(this.parser.nodeSet),e.from-this.block.from)}addLeafElement(e,t){this.addNode(this.buffer.writeElements(
Sr(t.children,e.marks),-t.from).finish(t.type,t.to-t.from),t.from)}finishContext(){let e=this.stack.pop(),t=this.stack[this.stack.length-1];t.addChild(e.toTree(
this.parser.nodeSet),e.from-t.from),this.block=t}finish(){for(;this.stack.length>1;)this.finishContext();return this.addGaps(this.block.toTree(this.parser.nodeSet,
this.lineStart))}addGaps(e){return this.ranges.length>1?Ts(this.ranges,0,e.topNode,this.ranges[0].from,this.reusePlaceholders):e}finishLeaf(e){for(let r of e.parsers)
if(r.finish(this,e))return;let t=Sr(this.parser.parseInline(e.content,e.start),e.marks);this.addNode(this.buffer.writeElements(t,-e.start).finish(g.Paragraph,e.
content.length),e.start)}elt(e,t,r,i){return typeof e=="string"?I(this.parser.getNodeType(e),t,r,i):new ln(e,t)}get buffer(){return new on(this.parser.nodeSet)}};
function Ts(n,e,t,r,i){let s=n[e].to,o=[],l=[],a=t.from+r;function f(h,c){for(;c?h>=s:h>s;){let u=n[e+1].from-s;r+=u,h+=u,e++,s=n[e].to}}for(let h=t.firstChild;h;h=
h.nextSibling){f(h.from+r,!0);let c=h.from+r,u,p=i.get(h.tree);p?u=p:h.to+r>s?(u=Ts(n,e,h,r,i),f(h.to+r,!1)):u=h.toTree(),o.push(u),l.push(c-a)}return f(t.to+r,
!1),new E(t.type,o,l,t.to+r-a,t.tree?t.tree.propValues:void 0)}var br=class n extends Je{constructor(e,t,r,i,s,o,l,a,f){super(),this.nodeSet=e,this.blockParsers=
t,this.leafBlockParsers=r,this.blockNames=i,this.endLeafBlock=s,this.skipContextMarkup=o,this.inlineParsers=l,this.inlineNames=a,this.wrappers=f,this.nodeTypes=
Object.create(null);for(let h of e.types)this.nodeTypes[h.name]=h.id}createParse(e,t,r){let i=new yr(this,e,t,r);for(let s of this.wrappers)i=s(i,e,t,r);return i}configure(e){
let t=xr(e);if(!t)return this;let{nodeSet:r,skipContextMarkup:i}=this,s=this.blockParsers.slice(),o=this.leafBlockParsers.slice(),l=this.blockNames.slice(),a=this.
inlineParsers.slice(),f=this.inlineNames.slice(),h=this.endLeafBlock.slice(),c=this.wrappers;if(xt(t.defineNodes)){i=Object.assign({},i);let u=r.types.slice(),p;
for(let m of t.defineNodes){let{name:y,block:V,composite:P,style:L}=typeof m=="string"?{name:m}:m;if(u.some(v=>v.name==y))continue;P&&(i[u.length]=(v,M,x)=>P(M,
x,v.value));let T=u.length,_=P?["Block","BlockContext"]:V?T>=g.ATXHeading1&&T<=g.SetextHeading2?["Block","LeafBlock","Heading"]:["Block","LeafBlock"]:void 0;u.push(
j.define({id:T,name:y,props:_&&[[C.group,_]]})),L&&(p||(p={}),Array.isArray(L)||L instanceof te?p[y]=L:Object.assign(p,L))}r=new Ke(u),p&&(r=r.extend(at(p)))}if(xt(
t.props)&&(r=r.extend(...t.props)),xt(t.remove))for(let u of t.remove){let p=this.blockNames.indexOf(u),m=this.inlineNames.indexOf(u);p>-1&&(s[p]=o[p]=void 0),m>
-1&&(a[m]=void 0)}if(xt(t.parseBlock))for(let u of t.parseBlock){let p=l.indexOf(u.name);if(p>-1)s[p]=u.parse,o[p]=u.leaf;else{let m=u.before?rn(l,u.before):u.after?
rn(l,u.after)+1:l.length-1;s.splice(m,0,u.parse),o.splice(m,0,u.leaf),l.splice(m,0,u.name)}u.endLeaf&&h.push(u.endLeaf)}if(xt(t.parseInline))for(let u of t.parseInline){
let p=f.indexOf(u.name);if(p>-1)a[p]=u.parse;else{let m=u.before?rn(f,u.before):u.after?rn(f,u.after)+1:f.length-1;a.splice(m,0,u.parse),f.splice(m,0,u.name)}}return t.
wrap&&(c=c.concat(t.wrap)),new n(r,s,o,l,h,i,a,f,c)}getNodeType(e){let t=this.nodeTypes[e];if(t==null)throw new RangeError(`Unknown node type '${e}'`);return t}parseInline(e,t){
let r=new $e(this,e,t);e:for(let i=t;i<r.end;){let s=r.char(i);for(let o of this.inlineParsers)if(o){let l=o(r,s,i);if(l>=0){i=l;continue e}}i++}return r.resolveMarkers(
0)}};function xt(n){return n!=null&&n.length>0}function xr(n){if(!Array.isArray(n))return n;if(n.length==0)return null;let e=xr(n[0]);if(n.length==1)return e;let t=xr(
n.slice(1));if(!t||!e)return e||t;let r=(o,l)=>(o||tt).concat(l||tt),i=e.wrap,s=t.wrap;return{props:r(e.props,t.props),defineNodes:r(e.defineNodes,t.defineNodes),
parseBlock:r(e.parseBlock,t.parseBlock),parseInline:r(e.parseInline,t.parseInline),remove:r(e.remove,t.remove),wrap:i?s?(o,l,a,f)=>i(s(o,l,a,f),l,a,f):i:s}}function rn(n,e){
let t=n.indexOf(e);if(t<0)throw new RangeError(`Position specified relative to unknown parser ${e}`);return t}var Ds=[j.none];for(let n=1,e;e=g[n];n++)Ds[n]=j.define(
{id:n,name:e,props:n>=g.Escape?[]:[[C.group,n in Ss?["Block","BlockContext"]:["Block","LeafBlock"]]],top:e=="Document"});var tt=[],on=class{constructor(e){this.
nodeSet=e,this.content=[],this.nodes=[]}write(e,t,r,i=0){return this.content.push(e,t,r,4+i*4),this}writeElements(e,t=0){for(let r of e)r.writeTo(this,t);return this}finish(e,t){
return E.build({buffer:this.content,nodeSet:this.nodeSet,reused:this.nodes,topID:e,length:t})}},_e=class{constructor(e,t,r,i=tt){this.type=e,this.from=t,this.to=
r,this.children=i}writeTo(e,t){let r=e.content.length;e.writeElements(this.children,t),e.content.push(this.type,this.from+t,this.to+t,e.content.length+4-r)}toTree(e){
return new on(e).writeElements(this.children,-this.from).finish(this.type,this.to-this.from)}},ln=class{constructor(e,t){this.tree=e,this.from=t}get to(){return this.
from+this.tree.length}get type(){return this.tree.type.id}get children(){return tt}writeTo(e,t){e.nodes.push(this.tree),e.content.push(e.nodes.length-1,this.from+
t,this.to+t,-1)}toTree(){return this.tree}};function I(n,e,t,r){return new _e(n,e,t,r)}var Mr={resolve:"Emphasis",mark:"EmphasisMark"},Br={resolve:"Emphasis",mark:"\
EmphasisMark"},Ue={},an={},X=class{constructor(e,t,r,i,s=r-t){this.type=e,this.from=t,this.to=r,this.side=i,this.size=s}},ds="!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~",
Ct=/[!"#$%&'()*+,\-.\/:;<=>?@\[\\\]^_`{|}~\xA1\u2010-\u2027]/;try{Ct=new RegExp("[\\p{S}|\\p{P}]","u")}catch{}var cr={Escape(n,e,t){if(e!=92||t==n.end-1)return-1;
let r=n.char(t+1);for(let i=0;i<ds.length;i++)if(ds.charCodeAt(i)==r)return n.append(I(g.Escape,t,t+2));return-1},Entity(n,e,t){if(e!=38)return-1;let r=/^(?:#\d+|#x[a-f\d]+|\w+);/i.
exec(n.slice(t+1,t+31));return r?n.append(I(g.Entity,t,t+1+r[0].length)):-1},InlineCode(n,e,t){if(e!=96||t&&n.char(t-1)==96)return-1;let r=t+1;for(;r<n.end&&n.char(
r)==96;)r++;let i=r-t,s=0;for(;r<n.end;r++)if(n.char(r)==96){if(s++,s==i&&n.char(r+1)!=96)return n.append(I(g.InlineCode,t,r+1,[I(g.CodeMark,t,t+i),I(g.CodeMark,
r+1-i,r+1)]))}else s=0;return-1},HTMLTag(n,e,t){if(e!=60||t==n.end-1)return-1;let r=n.slice(t+1,n.end),i=/^(?:[a-z][-\w+.]+:[^\s>]+|[a-z\d.!#$%&'*+/=?^_`{|}~-]+@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)*)>/i.
exec(r);if(i)return n.append(I(g.Autolink,t,t+1+i[0].length,[I(g.LinkMark,t,t+1),I(g.URL,t+1,t+i[0].length),I(g.LinkMark,t+i[0].length,t+1+i[0].length)]));let s=/^!--(?:-?>|[^]*?-->)/.
exec(r);if(s)return n.append(I(g.Comment,t,t+1+s[0].length));let o=/^\?[^]*?\?>/.exec(r);if(o)return n.append(I(g.ProcessingInstruction,t,t+1+o[0].length));let l=/^(?:![A-Z][^]*?>|!\[CDATA\[[^]*?\]\]>|\/[a-zA-Z][\w-]*\s*>|[a-zA-Z][\w-]*(\s+[a-zA-Z:_][\w-.:]*(?:\s*=\s*(?:[^\s"'=<>`]+|'[^']*'|"[^"]*"))?)*\s*\/?>)/.
exec(r);return l?n.append(I(g.HTMLTag,t,t+1+l[0].length)):-1},Emphasis(n,e,t){if(e!=95&&e!=42)return-1;let r=t+1;for(;n.char(r)==e;)r++;let i=n.slice(t-1,t),s=n.
slice(r,r+1),o=Ct.test(i),l=Ct.test(s),a=/\s|^$/.test(i),f=/\s|^$/.test(s),h=!f&&(!l||a||o),c=!a&&(!o||f||l),u=h&&(e==42||!c||o),p=c&&(e==42||!h||l);return n.append(
new X(e==95?Mr:Br,t,r,(u?1:0)|(p?2:0)))},HardBreak(n,e,t){if(e==92&&n.char(t+1)==10)return n.append(I(g.HardBreak,t,t+2));if(e==32){let r=t+1;for(;n.char(r)==32;)
r++;if(n.char(r)==10&&r>=t+2)return n.append(I(g.HardBreak,t,r+1))}return-1},Link(n,e,t){return e==91?n.append(new X(Ue,t,t+1,1)):-1},Image(n,e,t){return e==33&&
n.char(t+1)==91?n.append(new X(an,t,t+2,1)):-1},LinkEnd(n,e,t){if(e!=93)return-1;for(let r=n.parts.length-1;r>=0;r--){let i=n.parts[r];if(i instanceof X&&(i.type==
Ue||i.type==an)){if(!i.side||n.skipSpace(i.to)==t&&!/[(\[]/.test(n.slice(t+1,t+2)))return n.parts[r]=null,-1;let s=n.takeContent(r),o=n.parts[r]=Aa(n,s,i.type==
Ue?g.Link:g.Image,i.from,t+1);if(i.type==Ue)for(let l=0;l<r;l++){let a=n.parts[l];a instanceof X&&a.type==Ue&&(a.side=0)}return o.to}}return-1}};function Aa(n,e,t,r,i){
let{text:s}=n,o=n.char(i),l=i;if(e.unshift(I(g.LinkMark,r,r+(t==g.Image?2:1))),e.push(I(g.LinkMark,i-1,i)),o==40){let a=n.skipSpace(i+1),f=Ps(s,a-n.offset,n.offset),
h;f&&(a=n.skipSpace(f.to),a!=f.to&&(h=Os(s,a-n.offset,n.offset),h&&(a=n.skipSpace(h.to)))),n.char(a)==41&&(e.push(I(g.LinkMark,i,i+1)),l=a+1,f&&e.push(f),h&&e.push(
h),e.push(I(g.LinkMark,a,l)))}else if(o==91){let a=Ns(s,i-n.offset,n.offset,!1);a&&(e.push(a),l=a.to)}return I(t,r,l,e)}function Ps(n,e,t){if(n.charCodeAt(e)==60){
for(let i=e+1,s=!1;i<n.length;i++){let o=n.charCodeAt(i);if(o==62&&!s)return I(g.URL,e+t,i+1+t);if(o==60&&!s||o==10)return!1;s=!s&&o==92}return null}else{let i=0,
s=e;for(let o=!1;s<n.length;s++){let l=n.charCodeAt(s);if(Y(l))break;if(o)o=!1;else if(l==40)i++;else if(l==41){if(!i)break;i--}else l==92&&(o=!0)}return s>e?I(
g.URL,e+t,s+t):s==n.length?null:!1}}function Os(n,e,t){let r=n.charCodeAt(e);if(r!=39&&r!=34&&r!=40)return!1;let i=r==40?41:r;for(let s=e+1,o=!1;s<n.length;s++){
let l=n.charCodeAt(s);if(o)o=!1;else{if(l==i)return I(g.LinkTitle,e+t,s+1+t);l==92&&(o=!0)}}return null}function Ns(n,e,t,r){for(let i=!1,s=e+1,o=Math.min(n.length,
s+1e3);s<o;s++){let l=n.charCodeAt(s);if(i)i=!1;else{if(l==93)return r?!1:I(g.LinkLabel,e+t,s+1+t);if(r&&!Y(l)&&(r=!1),l==91)return!1;l==92&&(i=!0)}}return null}
var $e=class{constructor(e,t,r){this.parser=e,this.text=t,this.offset=r,this.parts=[]}char(e){return e>=this.end?-1:this.text.charCodeAt(e-this.offset)}get end(){
return this.offset+this.text.length}slice(e,t){return this.text.slice(e-this.offset,t-this.offset)}append(e){return this.parts.push(e),e.to}addDelimiter(e,t,r,i,s){
return this.append(new X(e,t,r,(i?1:0)|(s?2:0)))}get hasOpenLink(){for(let e=this.parts.length-1;e>=0;e--){let t=this.parts[e];if(t instanceof X&&(t.type==Ue||t.
type==an))return!0}return!1}addElement(e){return this.append(e)}resolveMarkers(e){for(let r=e;r<this.parts.length;r++){let i=this.parts[r];if(!(i instanceof X&&
i.type.resolve&&i.side&2))continue;let s=i.type==Mr||i.type==Br,o=i.to-i.from,l,a=r-1;for(;a>=e;a--){let y=this.parts[a];if(y instanceof X&&y.side&1&&y.type==i.
type&&!(s&&(i.side&1||y.side&2)&&(y.size+i.size)%3==0&&(y.size%3||i.size%3))){l=y;break}}if(!l)continue;let f=i.type.resolve,h=[],c=l.from,u=i.to;if(s){let y=Math.
min(2,l.to-l.from,o);c=l.to-y,u=i.from+y,f=y==1?"Emphasis":"StrongEmphasis"}l.type.mark&&h.push(this.elt(l.type.mark,c,l.to));for(let y=a+1;y<r;y++)this.parts[y]instanceof
_e&&h.push(this.parts[y]),this.parts[y]=null;i.type.mark&&h.push(this.elt(i.type.mark,i.from,u));let p=this.elt(f,c,u,h);this.parts[a]=s&&l.from!=c?new X(l.type,
l.from,c,l.side,l.size):null,(this.parts[r]=s&&i.to!=u?new X(i.type,u,i.to,i.side,i.size):null)?this.parts.splice(r,0,p):this.parts[r]=p}let t=[];for(let r=e;r<
this.parts.length;r++){let i=this.parts[r];i instanceof _e&&t.push(i)}return t}findOpeningDelimiter(e){for(let t=this.parts.length-1;t>=0;t--){let r=this.parts[t];
if(r instanceof X&&r.type==e&&r.side&1)return t}return null}takeContent(e){let t=this.resolveMarkers(e);return this.parts.length=e,t}getDelimiterAt(e){let t=this.
parts[e];return t instanceof X?t:null}skipSpace(e){return St(this.text,e-this.offset)+this.offset}elt(e,t,r,i){return typeof e=="string"?I(this.parser.getNodeType(
e),t,r,i):new ln(e,t)}};$e.linkStart=Ue;$e.imageStart=an;$e.emphasisAsterisk=Br;$e.emphasisUnderscore=Mr;function Sr(n,e){if(!e.length)return n;if(!n.length)return e;
let t=n.slice(),r=0;for(let i of e){for(;r<t.length&&t[r].to<i.to;)r++;if(r<t.length&&t[r].from<i.from){let s=t[r];s instanceof _e&&(t[r]=new _e(s.type,s.from,s.
to,Sr(s.children,[i])))}else t.splice(r++,0,i)}return t}function La(n,e,t){for(let r=e,i=!1;r>n;){let s=Math.max(n,r-256),o=t.read(s,r);for(let l=o.length-1;l>=
0;l--){let a=o.charCodeAt(l);if(a==10){if(i)return s+l;i=!0}else!Y(a)&&a!=62&&(i=!1)}r=s}return n}var Rs=[g.CodeBlock,g.ListItem,g.OrderedList,g.BulletList],wr=class{constructor(e,t){
this.fragments=e,this.input=t,this.i=0,this.fragment=null,this.fragmentEnd=-1,this.cursor=null,e.length&&(this.fragment=e[this.i++])}nextFragment(){this.fragment=
this.i<this.fragments.length?this.fragments[this.i++]:null,this.cursor=null,this.fragmentEnd=-1}moveTo(e,t){for(;this.fragment&&this.fragment.to<=e;)this.nextFragment();
if(!this.fragment||this.fragment.from>(e?e-1:0))return!1;this.fragmentEnd<0&&(this.fragmentEnd=this.fragment.openEnd?La(this.fragment.from,this.fragment.to,this.
input):this.fragment.to);let r=this.cursor;r||(r=this.cursor=this.fragment.tree.cursor(N.IncludeAnonymous|N.IgnoreMounts),r.firstChild());let i=e+this.fragment.
offset;for(;r.to<=i;)if(!r.parent())return!1;for(;;){if(r.from>=i)return this.fragment.from<=t;if(!r.childAfter(i))return!1}}matches(e){let t=this.cursor.tree;for(;t&&
t.type.isAnonymous&&t.children[0]instanceof E;)t=t.children[0];return t&&t.prop(C.contextHash)==e}takeNodes(e){let t=this.cursor,r=this.fragment.offset,i=this.fragmentEnd-
(this.fragment.openEnd?1:0),s=e.absoluteLineStart,o=s,l=e.block.children.length,a=e.lineStart-e.block.from>>2,f=o,h=l;e:for(;;){if(t.to-r>Math.min(i,e.to)||t.type.
isAnonymous&&t.tree&&(t.to-t.from>a||!Ma(t.tree))){if(t.type.isAnonymous&&t.firstChild())continue;break}let c=Fs(t.from-r,e.ranges);if(t.to-r<=e.ranges[e.rangeI].
to)e.addNode(t.tree,c);else{let u=new E(e.parser.nodeSet.types[g.Paragraph],[],[],0,e.block.hashProp);e.reusePlaceholders.set(u,t.tree),e.addNode(u,c)}for((t.type.
isAnonymous||t.type.is("Block"))&&(t.type.isAnonymous||Rs.indexOf(t.type.id)<0?(o=f=t.to-r,l=h=e.block.children.length):(o=f,l=h,t.type.id==g.ListItem&&(f=t.to-
r,h=e.block.children.length)));;){if(t.nextSibling())continue e;if(!t.parent()||!t.type.isAnonymous)break e}}for(;e.block.children.length>l;)e.block.children.pop(),
e.block.positions.pop();return o-s}};function Ma(n){for(;n.type.isAnonymous;){let e=n.children[n.children.length-1];if(e instanceof E)n=e;else return!1}return n.
type.is("Block")&&Rs.indexOf(n.type.id)<0}function Fs(n,e){let t=n;for(let r=1;r<e.length;r++){let i=e[r-1].to,s=e[r].from;i<n&&(t-=s-i)}return t}var Ba=at({"Bl\
ockquote/...":d.quote,HorizontalRule:d.contentSeparator,"ATXHeading1/... SetextHeading1/...":d.heading1,"ATXHeading2/... SetextHeading2/...":d.heading2,"ATXHead\
ing3/...":d.heading3,"ATXHeading4/...":d.heading4,"ATXHeading5/...":d.heading5,"ATXHeading6/...":d.heading6,"Comment CommentBlock":d.comment,Escape:d.escape,Entity:d.
character,"Emphasis/...":d.emphasis,"StrongEmphasis/...":d.strong,"Link/... Image/...":d.link,"OrderedList/... BulletList/...":d.list,"BlockQuote/...":d.quote,"\
InlineCode CodeText":d.monospace,"URL Autolink":d.url,"HeaderMark HardBreak QuoteMark ListMark LinkMark EmphasisMark CodeMark":d.processingInstruction,"CodeInfo\
 LinkLabel":d.labelName,LinkTitle:d.string,Paragraph:d.content}),Hs=new br(new Ke(Ds).extend(Ba),Object.keys(nn).map(n=>nn[n]),Object.keys(nn).map(n=>Es[n]),Object.
keys(nn),Ca,Ss,Object.keys(cr).map(n=>cr[n]),Object.keys(cr),[]);var Ia={resolve:"Strikethrough",mark:"StrikethroughMark"},zs={defineNodes:[{name:"Strikethrough",style:{"Strikethrough/...":d.strikethrough}},{name:"Strikethrou\
ghMark",style:d.processingInstruction}],parseInline:[{name:"Strikethrough",parse(n,e,t){if(e!=126||n.char(t+1)!=126||n.char(t+2)==126)return-1;let r=n.slice(t-1,
t),i=n.slice(t+2,t+3),s=/\s|^$/.test(r),o=/\s|^$/.test(i),l=Ct.test(r),a=Ct.test(i);return n.addDelimiter(Ia,t,t+2,!o&&(!a||s||l),!s&&(!l||o||a))},after:"Emphas\
is"}]};function wt(n,e,t=0,r,i=0){let s=0,o=!0,l=-1,a=-1,f=!1,h=()=>{r.push(n.elt("TableCell",i+l,i+a,n.parser.parseInline(e.slice(l,a),i+l)))};for(let c=t;c<e.
length;c++){let u=e.charCodeAt(c);u==124&&!f?((!o||l>-1)&&s++,o=!1,r&&(l>-1&&h(),r.push(n.elt("TableDelimiter",c+i,c+i+1))),l=a=-1):(f||u!=32&&u!=9)&&(l<0&&(l=c),
a=c+1),f=!f&&u==92}return l>-1&&(s++,r&&h()),s}function ps(n,e){for(let t=e;t<n.length;t++){let r=n.charCodeAt(t);if(r==124)return!0;r==92&&t++}return!1}var Ws=/^(?:\s*>)*(?:\s*\|)?(\s*:?-+:?\s*\|)+(\s*:?-+:?\s*)?$/,
hn=class{constructor(){this.rows=null}nextLine(e,t,r){if(this.rows==null){this.rows=!1;let i;if((t.next==45||t.next==58||t.next==124)&&Ws.test(i=t.text.slice(t.
pos))){let s=[];wt(e,r.content,0,s,r.start)==wt(e,i,0)&&(this.rows=[e.elt("TableHeader",r.start,r.start+r.content.length,s),e.elt("TableDelimiter",e.lineStart+t.
pos,e.lineStart+t.text.length)])}}else if(this.rows){let i=[];wt(e,t.text,t.pos,i,e.lineStart),this.rows.push(e.elt("TableRow",e.lineStart+t.pos,e.lineStart+t.text.
length,i))}return!1}finish(e,t){return this.rows?(e.addLeafElement(t,e.elt("Table",t.start,t.start+t.content.length,this.rows)),!0):!1}},Us={defineNodes:[{name:"\
Table",block:!0},{name:"TableHeader",style:{"TableHeader/...":d.heading}},"TableRow",{name:"TableCell",style:d.content},{name:"TableDelimiter",style:d.processingInstruction}],
parseBlock:[{name:"Table",leaf(n,e){return ps(e.content,0)?new hn:null},endLeaf(n,e,t){if(t.parsers.some(i=>i instanceof hn)||!ps(e.text,e.basePos))return!1;let r=n.
peekLine();return Ws.test(r)&&wt(n,e.text,e.basePos)==wt(n,r,e.basePos)},before:"SetextHeading"}]},Cr=class{nextLine(){return!1}finish(e,t){return e.addLeafElement(
t,e.elt("Task",t.start,t.start+t.content.length,[e.elt("TaskMarker",t.start,t.start+3),...e.parser.parseInline(t.content.slice(3),t.start+3)])),!0}},_s={defineNodes:[
{name:"Task",block:!0,style:d.list},{name:"TaskMarker",style:d.atom}],parseBlock:[{name:"TaskList",leaf(n,e){return/^\[[ xX]\][ \t]/.test(e.content)&&n.parentType().
name=="ListItem"?new Cr:null},after:"SetextHeading"}]},ms=/(www\.)|(https?:\/\/)|([\w.+-]{1,100}@)|(mailto:|xmpp:)/gy,gs=/[\w-]+(\.[\w-]+)+(:\d+)?(\/[^\s<]*)?/gy,
Ea=/[\w-]+\.[\w-]+($|[/:])/,ks=/[\w.+-]+@[\w-]+(\.[\w.-]+)+/gy,ys=/\/[a-zA-Z\d@.]+/gy;function bs(n,e,t,r){let i=0;for(let s=e;s<t;s++)n[s]==r&&i++;return i}function Ta(n,e){
gs.lastIndex=e;let t=gs.exec(n);if(!t||Ea.exec(t[0])[0].indexOf("_")>-1)return-1;let r=e+t[0].length;for(;;){let i=n[r-1],s;if(/[?!.,:*_~]/.test(i)||i==")"&&bs(
n,e,r,")")>bs(n,e,r,"("))r--;else if(i==";"&&(s=/&(?:#\d+|#x[a-f\d]+|\w+);$/.exec(n.slice(e,r))))r=e+s.index;else break}return r}function xs(n,e){ks.lastIndex=e;
let t=ks.exec(n);if(!t)return-1;let r=t[0][t[0].length-1];return r=="_"||r=="-"?-1:e+t[0].length-(r=="."?1:0)}var $s={parseInline:[{name:"Autolink",parse(n,e,t){
let r=t-n.offset;if(r&&/\w/.test(n.text[r-1]))return-1;ms.lastIndex=r;let i=ms.exec(n.text),s=-1;if(!i)return-1;if(i[1]||i[2]){if(s=Ta(n.text,r+i[0].length),s>-1&&
n.hasOpenLink){let o=/([^\[\]]|\[[^\]]*\])*/.exec(n.text.slice(r,s));s=r+o[0].length}}else i[3]?s=xs(n.text,r):(s=xs(n.text,r+i[0].length),s>-1&&i[0]=="xmpp:"&&
(ys.lastIndex=s,i=ys.exec(n.text),i&&(s=i.index+i[0].length)));return s<0?-1:(n.addElement(n.elt("URL",t,s+n.offset)),s+n.offset)}}]};function js(n,e,t){return(r,i,s)=>{if(i!=n||r.char(s+1)==n)return-1;let o=[r.elt(t,s,s+1)];for(let l=s+1;l<r.end;l++){let a=r.char(l);if(a==n)return r.addElement(
r.elt(e,s,l+1,o.concat(r.elt(t,l,l+1))));if(a==92&&o.push(r.elt("Escape",l,l+++2)),Y(a))break}return-1}}var dh={defineNodes:[{name:"Superscript",style:d.special(
d.content)},{name:"SuperscriptMark",style:d.processingInstruction}],parseInline:[{name:"Superscript",parse:js(94,"Superscript","SuperscriptMark")}]},ph={defineNodes:[
{name:"Subscript",style:d.special(d.content)},{name:"SubscriptMark",style:d.processingInstruction}],parseInline:[{name:"Subscript",parse:js(126,"Subscript","Sub\
scriptMark")}]},mh={defineNodes:[{name:"Emoji",style:d.character}],parseInline:[{name:"Emoji",parse(n,e,t){let r;return e!=58||!(r=/^[a-zA-Z_0-9]+:/.exec(n.slice(
t+1,n.end)))?-1:n.addElement(n.elt("Emoji",t,t+1+r[0].length))}}]};return Qs(Da);})();
