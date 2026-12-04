import { Link } from "react-router-dom";
import SmallHeroCard from "../components/SmallHeroCard";
import NavBar from "../components/NavBar";
import { useCyberNews } from "../hooks/useCyberNews";

const buttonClass =
    "font-Text font-medium text-center rounded-full bg-[#00A6FB] px-5 py-1 cursor-pointer hover:scale-110 transition disabled:opacity-60 disabled:cursor-default disabled:hover:scale-100";

const formatNewsDate = (date) =>
    date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

function NewsCard({ post, isLatest }) {
    return (
        <article className="flex flex-col gap-3 h-full bg-[#09090B] text-[#F9F4F4] border-[#00A6FB] border-solid border-2 rounded-xl p-5 shadow-(--card-Shadow) text-left">
            <div className="flex items-center gap-2 text-sm font-Text text-[#F9F4F4]/70">
                {isLatest && (
                    <span className="rounded-full bg-[#00A6FB] text-[#09090B] px-2 py-0.5 font-semibold">Latest</span>
                )}
                <time dateTime={post.date.toISOString()}>{formatNewsDate(post.date)}</time>
            </div>
            <h3 className="text-xl font-SubHeading font-bold leading-snug">{post.title}</h3>
            {post.summary && (
                <p className="font-Text text-base text-[#F9F4F4]/85 line-clamp-5">{post.summary}</p>
            )}
            {post.url && (
                <a
                    href={post.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${buttonClass} mt-auto self-start`}
                >
                    Read full article
                    <span className="sr-only"> (opens The Hacker News in a new tab)</span>
                </a>
            )}
        </article>
    );
}

// Stories from the Daily Cyber News Bot, the same posts as the forum's news channel.
function LatestNews() {
    const { posts, status, hasMore, loadingMore, loadMoreFailed, loadMore, retry } = useCyberNews();

    let content;
    if (status === "loading") {
        content = (
            <p role="status" className="font-SubHeading text-xl text-center py-8">Loading the latest news...</p>
        );
    } else if (status === "error") {
        content = (
            <div role="alert" className="flex flex-col items-center gap-4 py-8">
                <p className="font-SubHeading text-xl text-center">Couldn't load the latest news.</p>
                <button type="button" onClick={retry} className={buttonClass}>Try again</button>
            </div>
        );
    } else if (posts.length === 0) {
        content = (
            <div className="text-center py-8">
                <h3 className="font-SubHeading text-2xl">No news yet</h3>
                <p className="font-Text text-lg mt-2">A new story is posted every day. Check back tomorrow.</p>
            </div>
        );
    } else {
        content = (
            <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {posts.map((post, index) => (
                        <NewsCard key={post.id} post={post} isLatest={index === 0} />
                    ))}
                </div>
                {loadMoreFailed && (
                    <p role="alert" className="font-Text text-center mt-6">Couldn't load more stories. Try again.</p>
                )}
                {hasMore && (
                    <div className="flex justify-center mt-8">
                        <button type="button" onClick={loadMore} disabled={loadingMore} className={buttonClass}>
                            {loadingMore ? "Loading..." : "Load older stories"}
                        </button>
                    </div>
                )}
            </>
        );
    }

    return (
        <section id="latest-news" aria-labelledby="latest-news-heading" className="max-w-6xl mx-auto px-4 mb-16 text-[#F9F4F4]">
            <h2 id="latest-news-heading" className="text-center text-4xl md:text-5xl font-SubHeading font-bold mt-8 mb-4">
                Latest News
            </h2>
            <p className="font-Text text-lg text-center mb-8">
                A new story from The Hacker News every day.{" "}
                <Link to="/forum" className="text-[#00A6FB] underline hover:no-underline">
                    Discuss it in the forum
                </Link>
                .
            </p>
            {content}
        </section>
    );
}

function CurrentEventPage(){

    return (
            <>
                <NavBar className="mb-16">
                    <a href="/" className="hover:text-[#00A6FB]"> Home</a>
                </NavBar>
               <div id="container" className="pt-28">
                <h1 className="text-3xl md:text-5xl text-[#F9F4F4] text-center font-Heading font-bold mt-4 mb-8 px-4 animate-pulse ">Stay informed with the latest cybersecurity news </h1>
                    <LatestNews />

                    <div id="malware" className="mt-4 mb-4">
                        <div> 
                            <h1 className="text-center text-4xl md:text-5xl text-[#F9F4F4] text-center font-SubHeading font-bold px-4 mt-8 mb-8"> Malware </h1>
                        </div> 

                        <div className="flex flex-col lg:flex-row gap-8 lg:gap-16 justify-center items-center mt-8 mb-8 pl-4 pr-4"> 
                            <SmallHeroCard> 
                                <h2 className="text-xl font-Text mb-4 text-center"> CISA </h2>
                                <p className="text-xl font-Text mb-4 text-center"> 
                                    CISA provides official alerts and guidance on the latest malware threats and defenses.
                                </p>
                                <a href="https://www.cisa.gov/topics/cyber-threats-and-advisories" target="_blank" rel="noopener noreferrer"  
                                className="mt-4 font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                                >  
                                Visit Site
                                </a>
                            </SmallHeroCard> 
                               
                            <SmallHeroCard>  
                                <h2 className="text-xl font-Text mb-4 text-center"> The Hacker News</h2>
                                <p className="text-xl font-Text mb-4 text-center"> 
                                    Covers the latest malware campaigns, vulnerabilities exploited to deliver malicious payloads, and evolving cyber‑attack techniques.
                                </p> 
                                <a href="https://thehackernews.com/search/label/Malware" target="_blank" rel="noopener noreferrer"  
                                className="font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                                >  
                                Visit Site
                                </a>  
                            </SmallHeroCard> 
                            
                            <SmallHeroCard>  
                                <h2 className="text-xl font-Text mb-4 text-center"> NIST</h2>
                                <p className="text-xl font-Text mb-4 text-center"> 
                                    A guide from NIST focused on preventing malware.
                                </p> 
                                <a href="https://csrc.nist.gov/pubs/sp/800/83/r1/final" target="_blank" rel="noopener noreferrer"  
                                className="font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                                >  
                                Visit Site
                                </a>
                            </SmallHeroCard>
                        </div>
                        
                    </div> 


                    <div id="vunerabilities"> 
                        <div className="text-center"> 
                            <h1 className="text-center text-4xl md:text-5xl text-[#F9F4F4] text-center font-SubHeading font-bold px-4 mb-4">Vunerabilities </h1>   
                        </div>

                        <div className="flex flex-col lg:flex-row gap-8 lg:gap-16 justify-center items-center mt-8 mb-8 pl-4 pr-4"> 
                            <SmallHeroCard>  
                                <h2 className="text-xl font-Text mb-4 text-center"> CISA – Known Exploited Vulnerabilities Catalog</h2>
                                <p className="text-xl font-Text mb-4 text-center"> 
                                    The official U.S. government database of actively exploited vulnerabilities.
                                </p>
                                <a href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog" target="_blank" rel="noopener noreferrer"  
                                className="mt-4 font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                                >  
                                Visit Site
                                </a>
                            </SmallHeroCard> 
                            
                            <SmallHeroCard>  
                                <h2 className="text-xl font-Text mb-4 text-center"> NIST – National Vulnerability Database (NVD)</h2>
                                <p className="text-xl font-Text mb-4 text-center"> 
                                    A U.S. government database for tracking and analyzing known software and hardware vulnerabilities.
                                </p>
                                <a href="https://nvd.nist.gov/vuln" target="_blank" rel="noopener noreferrer"  
                                className="mt-4 font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                                >  
                                Visit Site
                                </a>
                            </SmallHeroCard> 
                            
                            <SmallHeroCard>  
                                <h2 className="text-xl font-Text mb-4 text-center"> Cisco Talos</h2>
                                <p className="text-xl font-Text mb-4 text-center"> 
                                    Stay up to date with Cisco Talos' latest vulnerability research, advisories, and in-depth security analyses.
                                </p>
                                <a href="https://talosintelligence.com/vulnerability_reports" target="_blank" rel="noopener noreferrer"  
                                className="mt-4 font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                                >  
                                Visit Site
                                </a>
                            </SmallHeroCard>
                        </div>
                        


                         

                    </div>


                    <div id="grc"> 
                        <div className="text-center"> 
                            <h1 className="text-center text-4xl md:text-5xl text-[#F9F4F4] text-center font-SubHeading font-bold px-4 mb-4" >Regulation/<wbr />Compliance </h1>   
                        </div>
                         
                         <div className="flex flex-col lg:flex-row gap-8 lg:gap-16 justify-center items-center mt-8 mb-8 pl-4 pr-4"> 
                            <SmallHeroCard>  
                                <h2 className="text-xl font-Text mb-4 text-center"> Dark Reading – Security & Compliance News</h2>
                                <p className="text-xl font-Text mb-4 text-center"> 
                                    Provides best practices for tracking regulations and compliance updates. 
                                </p>
                                <a href="https://www.darkreading.com/?utm" target="_blank" rel="noopener noreferrer"  
                                className="mt-4 font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                                >  
                                Visit Site
                                </a>
                            </SmallHeroCard> 
                            
                            <SmallHeroCard>  
                                <h2 className="text-xl font-Text mb-4 text-center"> Security Scorecard </h2>
                                <p className="text-xl font-Text mb-4 text-center"> 
                                    Focuses on industry trends, compliance requirements, and enterprise security updates.
                                </p>
                                <a href="https://securityscorecard.com/blog/how-to-stay-updated-on-cybersecurity-threats-and-trends/?utm" target="_blank" rel="noopener noreferrer"  
                                className="mt-4 font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                                >  
                                Visit Site
                                </a>
                            </SmallHeroCard> 
                            
                            <SmallHeroCard>  
                                <h2 className="text-xl font-Text mb-4 text-center">The Hacker News</h2>
                                <p className="text-xl font-Text mb-4 text-center"> 
                                   In-depth reporting on exploited software flaws, helping organizations understand attacker tactics and urgency of patching.
                                </p>
                                <a href="https://thehackernews.com/?utm" target="_blank" rel="noopener noreferrer"  
                                className="mt-4 font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                                >  
                                Visit Site
                                </a>
                            </SmallHeroCard>
                        </div>

                    </div> 

                    <div id="tools"> 
                        <div className="text-center"> 
                            <h1 className="text-center text-4xl md:text-5xl text-[#F9F4F4] text-center font-SubHeading font-bold px-4 mb-4">Updates on Cybersecurity Tools </h1>   
                        </div> 

                        <div className="flex flex-col lg:flex-row gap-8 lg:gap-16 justify-center items-center mt-8 mb-8 pl-4 pr-4"> 
                            <SmallHeroCard>  
                                <h2 className="text-xl font-Text mb-4 text-center"> The Hacker News</h2>
                                <p className="text-xl font-Text mb-4 text-center"> 
                                    Curated updates on the latest cybersecurity tools, innovations, and practical defenses from The Hacker News.
                                </p>
                                <a href="https://thehackernews.com/search/label/Security%20tools" target="_blank" rel="noopener noreferrer"  
                                className="mt-4 font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                                >  
                                Visit Site
                                </a>
                            </SmallHeroCard> 
                            
                            <SmallHeroCard>  
                                <h2 className="text-xl font-Text mb-4 text-center"> Security Week</h2>
                                <p className="text-xl font-Text mb-4 text-center"> 
                                    Expert‑driven news and updates spotlighting the latest security tools, innovations, and practical insights.
                                </p>
                                <a href="https://www.securityweek.com/topics/tool/" target="_blank" rel="noopener noreferrer"  
                                className="mt-4 font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                                >  
                                Visit Site
                                </a>
                            </SmallHeroCard> 
                            
                            <SmallHeroCard>  
                                <h2 className="text-xl font-Text mb-4 text-center"> Microsoft – Defender Antivirus Updates</h2>
                                <p className="text-xl font-Text mb-4 text-center"> 
                                    Microsoft’s official resource for the latest malware definitions and security intelligence updates.
                                </p>
                                <a href="https://www.microsoft.com/en-us/wdsi/defenderupdates" target="_blank" rel="noopener noreferrer"  
                                className="mt-4 font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                                >  
                                Visit Site
                                </a>
                            </SmallHeroCard>
                        </div>
                         


                    </div>

               </div> 
                
                
                
            </>


    ); 


} 


export default CurrentEventPage;