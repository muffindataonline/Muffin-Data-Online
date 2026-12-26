import {Link,useLocation} from 'react-router-dom'
import {licensing} from '../content/licenceTopics.js'
export default function Licensing(){
 const path=useLocation().pathname.replace(/\/$/,'')
 const r=licensing.find(i=>i.path===path)
 if(!r)return null
 return <article className="container-x py-20 text-ink">
 <nav><Link to="/">Muffin Data</Link> / Licensing</nav>
 <h1 className="mt-8 text-4xl font-semibold">{r.crumb}</h1>
 <p className="my-6 max-w-2xl text-xl">{r.description}</p>
 <section className="my-8 max-w-2xl">
   <h2 className="text-2xl">{r.question}</h2>
   <p className="mt-3">{r.example}</p>
   <h3 className="mt-6 text-xl">What to prepare</h3>
   <p className="mt-3">{r.prepare}</p>
 </section>
 <section className="bg-champagne-soft p-6"><h2 className="text-2xl">Before sharing anything</h2><p className="mt-3">{r.check}</p></section>
 <p className="my-6 max-w-2xl">A licensing enquiry is a request for review. Any direct acquisition requires separate approval and a signed agreement. Evaluation guarantees neither a purchase nor payment. Exclusivity requires express agreement. Describe authorized metadata only, without personal records or files.</p>
 <h2 className="text-2xl">Explore licensing topics</h2><ul className="my-6 grid gap-4 md:grid-cols-2">{licensing.filter(i=>i!==r).map(i=><li key={i.path}><Link className="underline" to={i.path}>{i.crumb}</Link></li>)}</ul></article>
}