import { motion } from "motion/react"
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";  
import HeroCard from "../components/HeroCard";
import AnimatedBackGround from "../components/AnimatedBackGround";
import { SignedIn, SignedOut, SignInButton, SignOutButton, UserButton } from "@clerk/clerk-react";
import SlideInText from "../components/SlideInText"; 
import {ShieldUser,ShieldCheck,Handshake,Compass,Globe,GlobeLock} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { useClerk } from '@clerk/clerk-react';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';


function LandingPage(){  
    const { signOut } = useClerk();
    const navigate = useNavigate();  

    const handleSignOut = async () => {
        try {
            await signOut();
            navigate('/'); 
        } catch (error) {
            console.error('Error signing out:', error);
        }
    }; 

    const location = useLocation();
  
    useEffect(() => {
        if (location.hash === '#features') {
        document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [location]);


    return ( 
        <> 
    
        <NavBar className="">  
        <a href="#about" className="hover:text-[#00A6FB]"> About Us</a> 
        <a href="#mission" className="hover:text-[#00A6FB]" > Mission</a>    
        <a href="#values" className="hover:text-[#00A6FB]"> Values</a>  
        <a href="#features" className="hover:text-[#00A6FB]"> Features</a>
        <SignedIn>  
            <Link 
                to="/profile" 
                className="hover:text-[#00A6FB]"
            >   
                Your Profile
            </Link>
            <button 
                onClick={handleSignOut} 
                className="hover:text-[#00A6FB] cursor-pointer bg-transparent border-none text-inherit"
                > 
                Sign Out
            </button>
            
        </SignedIn>
        </NavBar> 
    
    <AnimatedBackGround> 
        <section id="hero" className=" text-[#F9F4F4] min-h-screen w-full flex flex-col justify-center gap-6">  
            <div className=" text-center px-4"> 
                <h1 className="font-Heading font-bold text-5xl md:text-7xl">Welcome to HIPE-CYBER!</h1>  
            </div> 
            <div className="text-center px-4"> 
                <h2 className="font-SubHeading font-semibold text-4xl md:text-5xl animate-pulse">Cybersecurity made simple for every CUNY student.</h2> 
            </div> 
            <div className="flex justify-center gap-4 md:gap-8 px-4">  
                 <SignedOut>
                    <Link
                        to="/sign-in"
                        className="font-SubHeading font-bold text-2xl rounded-full bg-[#00A6FB]  
                        h-1xl w-40 md:w-48 p-2 cursor-pointer hover:scale-125 transition flex items-center justify-center"
                    >
                         Sign In
                    </Link>

                    <Link
                        to="/sign-up"
                        className="font-SubHeading font-bold text-2xl rounded-full bg-[#00A6FB]  
                        h-1xl w-40 md:w-48 p-2 cursor-pointer hover:scale-125 transition flex items-center justify-center"
                    >
                        Sign Up
                    </Link>

                </SignedOut>
            </div> 
        </section> 
    </AnimatedBackGround>
    
        <section id="about" className="bg-[#09090B] text-[#F9F4F4] text-center min-h-screen w-full flex flex-col items-center justify-center" > 
        <SlideInText> 
            <h1 className="font-SubHeading font-bold text-[#00A6FB] text-5xl md:text-6xl mb-4">About Us</h1>
            {/* Stacks below lg; from lg up it is the icon + a 768px text column (max-w-5xl = 256 + 768). */}
            <div id="about-container" className="flex flex-col lg:flex-row items-center w-full max-w-5xl px-4 lg:px-0">
                <div className="shrink-0">
                    <ShieldUser size={256} color={"#00A6FB"} className="w-40 h-40 md:w-64 md:h-64"/>
                </div>
                <div className="w-full lg:w-auto lg:flex-1 text-wrap place-self-center">
                    <p className="font-Text font-medium text-[#F9F4F4] text-center text-2xl "> 
                        Our platform is built for CUNY students of all majors and experience levels, making it easy to learn about cybersecurity in a way that fits your interests.  
                        By creating a profile with your background, goals, and skills, you’ll get content that’s relevant to you.  
                        Stay updated with organized news on topics like malware, vulnerabilities, compliance, and more. Additional features like learning resources, career tools,  
                        and a student forum are on the horizon to support you even further on your journey.
                    </p> 
                </div>  
            </div>
        </SlideInText>
        </section> 
    
        <section id="mission" className=" bg-[#09090B] text-[#F9F4F4] text-center min-h-screen w-full flex flex-col items-center justify-center"> 
          <SlideInText>  
            <h1 className="font-SubHeading font-bold text-[#00A6FB] text-5xl mb-4">Our Mission</h1>    
            <div id="mission-container" className="flex flex-col lg:flex-row items-center w-full max-w-[60rem] px-4 lg:px-0">
                <div className="shrink-0">
                    <GlobeLock size={192} color={"#00A6FB"} className="w-32 h-32 md:w-48 md:h-48"/>
                </div>

                <div className="font-Text font-medium text-2xl w-full lg:w-auto lg:flex-1 text-wrap place-self-center">
                    <p>  
                        Our mission is to help CUNY students learn about cybersecurity in a way that is simple and convenient.  
                        We aim to create a space where all students can grow, no matter their major, background, or skill level.  
                        Everything we do is focused on making cybersecurity easier to explore and understand. 
                    </p> 
                </div>  
             </div>

            
           </SlideInText>  
        </section> 
    
        <section id="values" className="bg-[#09090B] text-[#F9F4F4] text-center min-h-screen w-full flex flex-col items-center justify-center"> 
          <SlideInText> 
            <h1 className="font-SubHeading font-bold text-[#00A6FB] text-5xl mb-4"> Our Values</h1> 
            <div className="font-Text font-medium text-2xl w-full max-w-3xl px-4 md:px-0 space-y-4 md:space-y-0 text-wrap place-self-center">
                <div className="flex gap-4 items-center">
                    <ShieldCheck size={192} color={"#00A6FB"} className="shrink-0 w-20 h-20 md:w-48 md:h-48" />
                    <p>Integrity: We stay honest in everything we do, from how we learn security to how we treat each other. </p>
                </div>
                <div className="flex gap-4 items-center">
                  <Handshake size={192} color={"#00A6FB"} className="shrink-0 w-20 h-20 md:w-48 md:h-48"/>
                  <p>Collaboration: We support each other's growth by working together, sharing resources, and tackling challenges as one community.</p>
                </div>

                <div className="flex gap-4 items-center">
                    <Globe size={192} color={"#00A6FB"} className="shrink-0 w-20 h-20 md:w-48 md:h-48"/>
                    <p>Inclusivity: We welcome all CUNY students, regardless of background, major, or experience level—everyone has a place here. </p>   
                </div>
                 
            </div> 
          </SlideInText>
        </section> 
   
        <section id="features" className="bg-[#09090B] text-[#F9F4F4] min-h-screen w-full pl-2 pr-2"> 
           <SlideInText> 
            <h1 className="font-SubHeading font-bold text-[#00A6FB] text-5xl text-center mb-4">Our Features</h1> 
            <div id="feature-container" className="flex flex-col justify-center  pt-2"> 
                <div id="top-row" className="flex flex-wrap justify-center gap-6 mb-4">  
                    <HeroCard> 
                        <div className="h-12 pt-3"> 
                            <h2 className="font-SubHeading font-bold text-2xl">Current Events</h2> 
                        </div> 
                        <div className="h-48"> 
                            <p className="font-Text font-medium text-xl text-center mb-1">
                                Stay updated on cybersecurity news, key threats, and tools relevant to CUNY students and future professionals.  
                            </p>
                        </div>
                        <div className="h-12 flex flex-col item-center"> 
                            <Link
                                to="/current-events"
                                className="font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                            >
                                Learn more
                            </Link>
                        </div>  
                    </HeroCard> 
                    <HeroCard> 
                        <div className="h-12 pt-3"> 
                        <h2 className="font-SubHeading font-bold text-2xl">Forum</h2>  
                        </div> 
                        <div className="h-48"> 
                            <p className="font-Text font-medium text-xl text-center mb-1">
                                Join our forum to connect with other students.
                                Ask questions, share ideas, and learn together about cybersecurity topics and careers.
                            </p>  
                        </div>
                        
                        <div className="h-12 flex flex-col item-center"> 
                            <Link
                                to="/forum"
                                className="font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                            >
                                Learn more
                            </Link>    
                        </div>
                    </HeroCard> 
                
                    <HeroCard> 
                        <div className="h-12 pt-3"> 
                        <h2 className="font-SubHeading font-bold text-2xl">Learn</h2>    
                        </div> 
                        <div className="h-48"> 
                            <p className="font-Text font-medium text-xl text-center mb-1">
                                Get personalized learning resources based on what the community needs.
                                Explore topics, improve skills, and grow your cybersecurity knowledge.   
                            </p>
                        </div>
                            
                        <div className="h-12 flex flex-col item-center"> 
                            <Link
                                to="/learn"
                                className="font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                            >
                                Learn more
                            </Link>
                        </div>
                        
                    </HeroCard> 
                </div>
               <div id="bottom-row" className="flex flex-wrap justify-center gap-6 mb-8">
                    <HeroCard> 
                        <div className="h-12 pt-3"> 
                        <h2 className="font-SubHeading font-bold text-2xl">Get Involved</h2>    
                        </div> 
                        <div className="h-48"> 
                            <p className="font-Text font-medium text-xl text-center mb-1">
                                Find cybersecurity clubs and groups to join.  
                                Connect with other CUNY students interested in security, attend events, and build your network.   
                            </p>
                        </div>
                            
                        <div className="h-12 flex flex-col item-center"> 
                            <Link
                                to="/under-construction"
                                className="font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                            >
                                Learn more
                            </Link>
                        </div>
                        
                    </HeroCard> 

                    <HeroCard> 
                        <div className="h-12 pt-3"> 
                        <h2 className="font-SubHeading font-bold text-2xl">Roadmaps</h2>    
                        </div> 
                        <div className="h-48"> 
                            <p className="font-Text font-medium text-xl text-center mb-1">
                                See where you're headed in cybersecurity.  
                                Get clear steps for your role, track where you are, and know what's next.   
                            </p>
                        </div>
                            
                        <div className="h-12 flex flex-col item-center"> 
                            <Link
                                to="/under-construction"
                                className="font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                            >
                                Learn more
                            </Link>
                        </div>
                        
                    </HeroCard>
                    <HeroCard> 
                        <div className="h-12 pt-3"> 
                        <h2 className="font-SubHeading font-bold text-2xl">Events</h2>    
                        </div> 
                        <div className="h-48"> 
                            <p className="font-Text font-medium text-xl text-center mb-1">
                                Learn together, grow together.  
                                Create your own events or join sessions hosted by the community to build skills and connections.  
                            </p>
                        </div>
                            
                        <div className="h-12 flex flex-col item-center"> 
                            <Link
                                to="/events"
                                className="font-Text font-medium text-center rounded-full bg-[#00A6FB] h-1xl w-36 cursor-pointer hover:scale-125 transition"
                            >
                                Learn more
                            </Link>
                        </div>
                        
                    </HeroCard>

                </div>
            </div> 
            
          </SlideInText>
        </section>
    
        <Footer className="flex w-full"> 
        <a href="/" className="hover:text-[#00A6FB]"> Home</a>
        <a href="#about" className="hover:text-[#00A6FB]"> About Us</a> 
        <a href="#mission" className="hover:text-[#00A6FB]" > Mission</a>    
        <a href="#values" className="hover:text-[#00A6FB]"> Values</a>  
        <a href="#features" className="hover:text-[#00A6FB]"> Features</a>
        </Footer> 
    
        
        </>


    )

}

export default LandingPage