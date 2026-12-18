import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AnimatedSection from '../components/AnimatedSection';
import SEO from '../components/SEO';
import { apiFetch, resolveFileUrl } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import {
  FaBookOpen,
  FaFilePdf,
  FaAward,
  FaBullhorn,
  FaExternalLinkAlt,
  FaSearch,
  FaCalendarAlt,
  FaUserEdit,
  FaCheckCircle,
  FaPrint,
  FaLanguage,
  FaShieldAlt,
  FaQuoteRight,
  FaQuoteLeft,
  FaArrowRight,
  FaChevronLeft,
  FaChevronRight,
  FaExpandAlt,
  FaTimes,
  FaDownload,
  FaQrcode,
  FaLayerGroup,
  FaPlay,
  FaPause,
  FaLock,
  FaSignInAlt,
  FaUserPlus
} from 'react-icons/fa';

const featuredSliderPapers = [
  {
    id: 1,
    title: "Engineered Outrage: Youth, Media and the Ritual of Violence in Adolescence.",
    author: "Bikiran Dhar",
    category: "MEDIA & CULTURAL STUDIES",
    volume: "Volume I, Issue I (Jan 2026)",
    pages: "LIT01",
    doi: "",
    pdfUrl: "https://literaria-ajournaloftheenglishdepartmentwbsu.org/wp-content/uploads/2026/02/LIT0130012026.pdf",
    coverImg: "/literaria-inaugural-cover.jpg",
    abstract: "An examination of youth, media, and the ritual of violence in adolescence."
  },
  {
    id: 2,
    title: "Brihannala as a non-binary form of Arjun in Mahabharata: the history and politics behind the myth.",
    author: "Prarthana Roy",
    category: "GENDER & MYTHOLOGY",
    volume: "Volume I, Issue I (Jan 2026)",
    pages: "LIT02",
    doi: "",
    pdfUrl: "https://literaria-ajournaloftheenglishdepartmentwbsu.org/wp-content/uploads/2026/02/LIT0230012026.pdf",
    coverImg: "/literaria-inaugural-cover.jpg",
    abstract: "Exploring Brihannala as a non-binary form of Arjun in the Mahabharata and the history and politics behind the myth."
  },
  {
    id: 3,
    title: "Exiled in the Homeland: Migration, Refuge, and Diasporic Longings in the Fiction of Bibhutibhushan Bandyopadhyay.",
    author: "Anusua Roy",
    category: "MIGRATION & DIASPORA",
    volume: "Volume I, Issue I (Jan 2026)",
    pages: "LIT03",
    doi: "",
    pdfUrl: "https://literaria-ajournaloftheenglishdepartmentwbsu.org/wp-content/uploads/2026/02/LIT0330012026.pdf",
    coverImg: "/literaria-inaugural-cover.jpg",
    abstract: "Investigating migration, refuge, and diasporic longings in the fiction of Bibhutibhushan Bandyopadhyay."
  },
  {
    id: 4,
    title: "Fragmented Selves: Psychic and Embodied Disability in Erna Brodber’s Myal.",
    author: "Divyarati Ghosh",
    category: "DISABILITY & POSTCOLONIAL STUDIES",
    volume: "Volume I, Issue I (Jan 2026)",
    pages: "LIT04",
    doi: "",
    pdfUrl: "https://literaria-ajournaloftheenglishdepartmentwbsu.org/wp-content/uploads/2026/02/LIT0430012026-1.pdf",
    coverImg: "/literaria-inaugural-cover.jpg",
    abstract: "A study of psychic and embodied disability in Erna Brodber's Myal."
  },
  {
    id: 5,
    title: "Providing Refuge, Reclaiming Memory: Spatial Practices and Sensory Remains in Naktala’s Refugee Settlement.",
    author: "Mohona Chatterjee",
    category: "MEMORY & REFUGEE STUDIES",
    volume: "Volume I, Issue I (Jan 2026)",
    pages: "LIT05",
    doi: "",
    pdfUrl: "https://literaria-ajournaloftheenglishdepartmentwbsu.org/wp-content/uploads/2026/02/LIT0530012026.pdf",
    coverImg: "/literaria-inaugural-cover.jpg",
    abstract: "Exploring spatial practices and sensory remains in Naktala's refugee settlement."
  },
  {
    id: 6,
    title: "Narrative Transformation: Exploring The Cultural Impact Of Novel-To-Film Adaptations Of Select 21st Century Film Adaptations.",
    author: "Ambarish Upadhyay",
    category: "ADAPTATION & FILM STUDIES",
    volume: "Volume I, Issue I (Jan 2026)",
    pages: "LIT06",
    doi: "",
    pdfUrl: "https://literaria-ajournaloftheenglishdepartmentwbsu.org/wp-content/uploads/2026/02/LIT0630012026.pdf",
    coverImg: "/literaria-inaugural-cover.jpg",
    abstract: "Exploring the cultural impact of novel-to-film adaptations in select 21st-century cinema."
  },
  {
    id: 7,
    title: "Defining the affective implications in Lonely Castle in the Mirror and Dinner at the Homesick Restaurant: A Study of Affects through the lens of Silvan Tomkins.",
    author: "Suchetana Saha",
    category: "AFFECT THEORY & LITERATURE",
    volume: "Volume I, Issue I (Jan 2026)",
    pages: "LIT07",
    doi: "",
    pdfUrl: "https://literaria-ajournaloftheenglishdepartmentwbsu.org/wp-content/uploads/2026/02/LIT0730012026.pdf",
    coverImg: "/literaria-inaugural-cover.jpg",
    abstract: "A study of affects in Lonely Castle in the Mirror and Dinner at the Homesick Restaurant through the lens of Silvan Tomkins."
  },
  {
    id: 8,
    title: "An Indofuturist Turn of Population Genetics and the Re-making of Feminist Fictions in the Speculative Space of ‘Terminal City’, ‘Ascension’ and ‘The Savior Who Wasn’t’ in Soham Guha’s Fractal Dreams that Unmake.",
    author: "Tania Dhara and Simon Biswas",
    category: "SPECULATIVE FICTION & FEMINISM",
    volume: "Volume I, Issue I (Jan 2026)",
    pages: "LIT08",
    doi: "",
    pdfUrl: "https://literaria-ajournaloftheenglishdepartmentwbsu.org/wp-content/uploads/2026/02/LIT0830012026.pdf",
    coverImg: "/literaria-inaugural-cover.jpg",
    abstract: "An Indofuturist examination of population genetics and feminist fictions in Soham Guha's Fractal Dreams that Unmake."
  },
  {
    id: 9,
    title: "Eco-Poetics of a Journey: Nature as Psyche and Seasonal Guide in Richard C. Bower’s Pleasures in the Pathless Woods.",
    author: "Suman Adak",
    category: "ECO-POETICS & ENVIRONMENTAL HUMANITIES",
    volume: "Volume I, Issue I (Jan 2026)",
    pages: "LIT09",
    doi: "",
    pdfUrl: "https://literaria-ajournaloftheenglishdepartmentwbsu.org/wp-content/uploads/2026/02/LIT0930012026.pdf",
    coverImg: "/literaria-inaugural-cover.jpg",
    abstract: "Exploring nature as psyche and seasonal guide in Richard C. Bower's Pleasures in the Pathless Woods."
  },
  {
    id: 10,
    title: "Interrogating the ‘Santhal’ Reality: A Study of Destitution and Exploitation in Select Works of Hansda Sowvendra Sekhar.",
    author: "Shuvani Sengupta",
    category: "INDIGENOUS & TRIBAL LITERATURES",
    volume: "Volume I, Issue I (Jan 2026)",
    pages: "LIT10",
    doi: "",
    pdfUrl: "https://literaria-ajournaloftheenglishdepartmentwbsu.org/wp-content/uploads/2026/02/LIT1030012026.pdf",
    coverImg: "/literaria-inaugural-cover.jpg",
    abstract: "A study of destitution and exploitation in select works of Hansda Sowvendra Sekhar."
  },
  {
    id: 11,
    title: "Can Nature be humanized in Anthropocene? Human-Nature interface and the allegory of Anthropomorphism in Dhan Gopal Mukherji’s novella, Gay-Neck: The Story of a Pigeon (1927).",
    author: "Amlan Gayen",
    category: "ANTHROPOCENE & POSTHUMANISM",
    volume: "Volume I, Issue I (Jan 2026)",
    pages: "LIT11",
    doi: "",
    pdfUrl: "https://literaria-ajournaloftheenglishdepartmentwbsu.org/wp-content/uploads/2026/02/LIT1130012026.pdf",
    coverImg: "/literaria-inaugural-cover.jpg",
    abstract: "Examining the human-nature interface and the allegory of anthropomorphism in Dhan Gopal Mukherji's Gay-Neck: The Story of a Pigeon (1927)."
  }
];

const callTopics = [
  "Tiny Tales, Micro Literature as a mainstream literature",
  "Environmental Humanities",
  "Medical humanities / Neuro humanities",
  "Oral narratives in the contemporary",
  "Subaltern studies & Cultural studies",
  "Evolution of Literature & Intermediality",
  "Language & Indian Knowledge System",
  "Queer studies, Physics of speech & Literature"
];

const defaultArticles = [
  {
    id: 1,
    title: "Bridging Cinematic Narratives and Literary Depths: Fusions in Contemporary Mythological Novels Concerning Amish Tripathi’s Ram Chandra Series",
    author: "Garima Singh",
    pdfUrl: "/Volume%20I%20Issue%20III/TLS20250103_26.pdf",
    category: "MYTHOLOGICAL FICTION & CINEMA",
    volumeLabel: "Vol I, Issue III (July 2025)",
    pages: "pp. 26-30",
    doi: "10.5281/zenodo.1082326"
  },
  {
    id: 2,
    title: "Retelling the Past: Cinematic Narratives of Oppression and Resistance in Bolivia and Bengal",
    author: "Ahana Bhandari",
    pdfUrl: "/Volume%20I%20Issue%20III/TLS20250103_27.pdf",
    category: "COMPARATIVE CULTURAL STUDIES",
    volumeLabel: "Vol I, Issue III (July 2025)",
    pages: "pp. 31-36",
    doi: "10.5281/zenodo.1082327"
  },
  {
    id: 3,
    title: "What Did She Know About Transformation That We Don’t?",
    author: "Lina Mandal",
    pdfUrl: "/Volume%20I%20Issue%20III/TLS20250103_28.pdf",
    category: "LITERARY THEORY & CRITICISM",
    volumeLabel: "Vol I, Issue III (July 2025)",
    pages: "pp. 37-41",
    doi: "10.5281/zenodo.1082328"
  },
  {
    id: 4,
    title: "Laapataa Ladies: A Cinematic Satire on Gendered Invisibility and Rural Agency",
    author: "Satyam Kumar",
    pdfUrl: "/Volume%20I%20Issue%20III/TLS20250103_30.pdf",
    category: "GENDER STUDIES & FILM",
    volumeLabel: "Vol I, Issue III (July 2025)",
    pages: "pp. 42-47",
    doi: "10.5281/zenodo.1082330"
  },
  {
    id: 5,
    title: "Patachitra Tradition and Artist Kalam Pauta: A Theoretical Perspective on Art and Literature",
    author: "Dr. Rakesh Kaibartya",
    pdfUrl: "/Volume%20I%20Issue%20III/TLS20250103_31.pdf",
    category: "ART, FOLK TRADITION & LITERATURE",
    volumeLabel: "Vol I, Issue III (July 2025)",
    pages: "pp. 48-54",
    doi: "10.5281/zenodo.1082331"
  },
  {
    id: 6,
    title: "Beyond the Characters: Nature Shapes the Story in “Ullozhukku”",
    author: "Dona Joseph",
    pdfUrl: "/Volume%20I%20Issue%20III/TLS20250103_32.pdf",
    category: "ECO-CRITICISM & NARRATIVE",
    volumeLabel: "Vol I, Issue III (July 2025)",
    pages: "pp. 55-60",
    doi: "10.5281/zenodo.1082332"
  },
  {
    id: 7,
    title: "How Ideology Shapes Consumption: The Case of Oil Palm Industry and Red Meat Production",
    author: "Souvik Karmakar",
    pdfUrl: "/Volume%20I%20Issue%20III/TLS20250103_.33.pdf",
    category: "ENVIRONMENTAL SCIENCES & POLICY",
    volumeLabel: "Vol I, Issue III (July 2025)",
    pages: "pp. 61-68",
    doi: "10.5281/zenodo.1082333"
  },
  {
    id: 8,
    title: "From ‘Little Maiden’ to ‘The Witch’: Exploring the Themes of Vampirism, Witchcraft and the Female Wanderer Through a Biographical Reading of Mary Coleridge’s “The Witch”",
    author: "Shibangi Ghose",
    pdfUrl: "/Volume%20I%20Issue%20III/TLS20250103_34.pdf",
    category: "GOTHIC LITERATURE & GENDER",
    volumeLabel: "Vol I, Issue III (July 2025)",
    pages: "pp. 69-75",
    doi: "10.5281/zenodo.1082334"
  },
  {
    id: 9,
    title: "The Word as Weapon: Language, Power, and Black Male Representation in Morrison’s Narratives",
    author: "Sakshi Virmani",
    pdfUrl: "/Volume%20I%20Issue%20III/TLS20250103_37.pdf",
    category: "AFRICAN AMERICAN LITERATURE",
    volumeLabel: "Vol I, Issue III (July 2025)",
    pages: "pp. 76-82",
    doi: "10.5281/zenodo.1082337"
  },
  {
    id: 10,
    title: "Between Nations and Narratives: Transnational Engagement and Flexible Citizenship in American Betiya",
    author: "Kakoli Debnath and Dr. Binda Sah",
    pdfUrl: "/Volume%20I%20Issue%20III/TLS20250103_.38.pdf",
    category: "DIASPORA & TRANSNATIONALISM",
    volumeLabel: "Vol I, Issue III (July 2025)",
    pages: "pp. 83-90",
    doi: "10.5281/zenodo.1082338"
  }
];

const defaultPreviousIssues = [
  {
    id: "vol-1-iss-1",
    volume: "Volume I Issue I (December, 2023)",
    date: "December, 2023",
    status: "INAUGURAL ISSUE",
    coverImg: "/annousments/img2.png",
    description: "Inaugural volume establishing our multidisciplinary bridge between literary theory and empirical scientific inquiry.",
    link: "/archive?issue=vol-1-iss-1"
  },
  {
    id: "vol-1-iss-2",
    volume: "Volume I Issue II (January, 2025)",
    date: "January, 2025",
    status: "ARCHIVED ISSUE",
    coverImg: "/annousments/image copy.png",
    description: "Featuring peer-reviewed scholarship across modern cultural hermeneutics, socio-environmental dynamics, and medical humanities.",
    link: "/archive?issue=vol-1-iss-2"
  }
];

const formatTitle = (str) => {
  if (!str) return '';
  const trimmed = str.trim();
  const upperCount = (trimmed.match(/[A-Z]/g) || []).length;
  const letterCount = (trimmed.match(/[A-Za-z]/g) || []).length;
  if (letterCount > 5 && upperCount / letterCount > 0.65) {
    return trimmed
      .toLowerCase()
      .replace(/(?:^|\s|[-“"'(/\\])\S/g, (c) => c.toUpperCase())
      .replace(/\b(And|Of|In|On|At|To|For|With|A|An|The|By|From)\b/g, (m, p1, offset) =>
        offset === 0 ? m : m.toLowerCase()
      );
  }
  return trimmed;
};

const Home = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeModalPoster, setActiveModalPoster] = useState(null);
  const [activePdfViewer, setActivePdfViewer] = useState(null);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [pendingPdfItem, setPendingPdfItem] = useState(null);
  const [loading, setLoading] = useState(true);

  // Protected PDF Download Handler: Anyone can read online, but downloading/saving requires an account
  const handleDownloadPdf = (pdfUrl) => {
    if (!isAuthenticated) {
      setPendingPdfItem({ url: pdfUrl });
      setShowLoginPrompt(true);
      return;
    }
    // Authenticated user: open or trigger direct PDF download
    window.open(pdfUrl, '_blank', 'noopener,noreferrer');
  };

  // Live Database States
  const [liveArticles, setLiveArticles] = useState(defaultArticles);
  const [currentIssueInfo, setCurrentIssueInfo] = useState({
    title: "Our Latest Contribution Volume I Issue I (Jan 2026) is live..",
    volume: "Volume I",
    issue: "Issue III",
    date: "July, 2025",
    description: "This edition brings together rigorous cross-disciplinary investigations exploring contemporary mythological literature, cinema, gendered rural agency, folk art traditions, eco-criticism, and transnational identities.",
    coverImg: "/literaria-inaugural-cover.jpg",
    articlesCount: 10
  });
  const [previousIssuesList, setPreviousIssuesList] = useState(defaultPreviousIssues);

  // Live Announcements & Popup State
  const [announcements, setAnnouncements] = useState([]);
  const [activeAnnouncementIndex, setActiveAnnouncementIndex] = useState(0);
  const [showAnnouncementPopup, setShowAnnouncementPopup] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  // Featured Research Paper Showcase Slider State
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState('right');
  const [isSliderPaused, setIsSliderPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState(null);
  const [touchEndX, setTouchEndX] = useState(null);
  const sliderRef = useRef(null);

  const SLIDE_DURATION = 6500; // 6.5s per slide

  const nextSlide = useCallback(() => {
    setSlideDirection('right');
    setActiveSlideIndex((prev) => (prev + 1) % featuredSliderPapers.length);
  }, []);

  const prevSlide = useCallback(() => {
    setSlideDirection('left');
    setActiveSlideIndex((prev) => (prev > 0 ? prev - 1 : featuredSliderPapers.length - 1));
  }, []);

  const goToSlide = (idx) => {
    if (idx === activeSlideIndex) return;
    setSlideDirection(idx > activeSlideIndex ? 'right' : 'left');
    setActiveSlideIndex(idx);
  };

  // Auto-advance slider
  useEffect(() => {
    if (isSliderPaused) return;
    const timer = setInterval(() => {
      nextSlide();
    }, SLIDE_DURATION);
    return () => clearInterval(timer);
  }, [isSliderPaused, nextSlide]);

  // Keyboard navigation for slider
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (activeModalPoster || activePdfViewer || showAnnouncementPopup) return;
      if (e.key === 'ArrowRight') {
        nextSlide();
      } else if (e.key === 'ArrowLeft') {
        prevSlide();
      } else if (e.key === 'Escape') {
        setActiveModalPoster(null);
        setActivePdfViewer(null);
        setShowAnnouncementPopup(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nextSlide, prevSlide, activeModalPoster, activePdfViewer, showAnnouncementPopup]);

  const handleTouchStart = (e) => {
    setIsSliderPaused(true);
    setTouchStartX(e.targetTouches[0].clientX);
    setTouchEndX(null);
  };

  const handleTouchMove = (e) => {
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    setIsSliderPaused(false);
    if (touchStartX !== null && touchEndX !== null) {
      const distance = touchStartX - touchEndX;
      const minSwipeDistance = 40;
      if (distance > minSwipeDistance) {
        nextSlide();
      } else if (distance < -minSwipeDistance) {
        prevSlide();
      }
    }
    setTouchStartX(null);
    setTouchEndX(null);
  };

  useEffect(() => {
    const fetchLiveHomeData = async () => {
      try {
        const annRes = await apiFetch('/announcements?published_only=true');

        // Process Announcements only
        if (annRes && annRes.data && annRes.data.length > 0) {
          setAnnouncements(annRes.data);
          const latestAnn = annRes.data[0];
          
          const dismissedId = sessionStorage.getItem('dismissed_announcement_id');
          if (dismissedId !== String(latestAnn.announcement_id)) {
            setTimeout(() => {
              setShowAnnouncementPopup(true);
            }, 700);
          }
        }
      } catch (err) {
        console.warn('Live announcements fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLiveHomeData();
  }, []);

  const handleCloseAnnouncementPopup = () => {
    if (dontShowAgain && announcements[activeAnnouncementIndex]) {
      sessionStorage.setItem('dismissed_announcement_id', String(announcements[activeAnnouncementIndex].announcement_id));
    }
    setShowAnnouncementPopup(false);
  };

  const filteredArticles = liveArticles.filter((article) =>
    article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    article.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
    article.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (article.keywords && article.keywords.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const currentPaper = featuredSliderPapers[activeSlideIndex];

  return (
    <div className="flex-grow flex flex-col bg-[#F9F6F0] text-[#2C2C2C]">
      <SEO
        title="LITERARIA | A Multi-Disciplinary Journal for Literature and Science"
        description="LITERARIA (Department of English, WBSU) is an open-access, peer-reviewed journal publishing innovative multidisciplinary research at the intersection of literary theory and scientific disciplines."
        keywords="LITERARIA, academic journal, literature and science, peer-reviewed research, multidisciplinary humanities, open access"
        canonical="/"
      />
      
      {/* 1. CINEMATIC FEATURED RESEARCH PAPERS SLIDER */}
      <section
        ref={sliderRef}
        onMouseEnter={() => setIsSliderPaused(true)}
        onMouseLeave={() => setIsSliderPaused(false)}
        className="relative bg-[#1E2530] text-white overflow-hidden border-b border-[#8E7C68]/30"
      >
        <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10 relative z-10">
          <div className="flex items-center justify-between mb-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 bg-[#8E7C68]/20 border border-[#8E7C68]/40 text-[#D4AF37] rounded-full text-xs font-bold uppercase tracking-wider">
              Featured Research • {currentPaper.volume}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous slide"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <FaChevronLeft className="text-xs" />
              </button>
              <span className="text-xs text-gray-300 font-mono">
                {activeSlideIndex + 1} / {featuredSliderPapers.length}
              </span>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next slide"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <FaChevronRight className="text-xs" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-9 space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
                {currentPaper.category}
              </p>
              <h2 className="text-xl sm:text-2xl md:text-3xl font-bold font-serif leading-snug text-white">
                {currentPaper.title}
              </h2>
              <p className="text-sm text-gray-300 font-serif">
                By <span className="font-semibold text-white">{currentPaper.author}</span>
              </p>
              <p className="text-sm text-gray-400 line-clamp-2 max-w-3xl">
                {currentPaper.abstract}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActivePdfViewer({
                    title: currentPaper.title,
                    author: currentPaper.author,
                    pdfUrl: currentPaper.pdfUrl
                  })}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#8E7C68] hover:bg-[#7D6B57] text-white rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer"
                >
                  <FaFilePdf /> Read Paper
                </button>
                <Link
                  to="/current-issue"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs sm:text-sm font-semibold transition-all"
                >
                  View Current Issue <FaArrowRight className="text-xs" />
                </Link>
              </div>
            </div>
            <div className="hidden md:flex md:col-span-3 justify-end">
              <img
                src={currentPaper.coverImg || "/literaria-inaugural-cover.jpg"}
                alt={currentPaper.title}
                className="w-32 h-44 object-cover rounded-xl border border-white/20 shadow-lg"
              />
            </div>
          </div>

          <div className="flex items-center justify-center gap-1.5 mt-6">
            {featuredSliderPapers.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => goToSlide(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === activeSlideIndex ? 'w-6 bg-[#D4AF37]' : 'w-1.5 bg-white/30 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        </div>
      </section>
      {/* 2. JOURNAL INTRODUCTION & MISSION HERO SECTION */}
      <AnimatedSection animation="fade-in" duration={800}>
      <section className="bg-gradient-to-b from-white via-[#FAF7F2] to-[#F3EEE5] border-b border-[#E5E0D8] py-16 md:py-20 px-4 relative overflow-hidden">
        {/* Subtle decorative background circles */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#8E7C68]/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-[#1E2530]/5 rounded-full blur-2xl pointer-events-none -ml-20 -mb-20"></div>

        <div className="max-w-6xl mx-auto text-center relative z-10">
          
          <AnimatedSection animation="fade-up" delay={100}>
          {/* Journal Badges */}
          <div className="flex flex-wrap justify-center items-center gap-2 md:gap-3 mb-6">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-[#1E2530] text-[#F9F6F0] rounded-full text-xs md:text-sm font-semibold tracking-wider shadow-sm">
              <FaAward className="text-[#D4AF37]" /> Department of English, WBSU
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-white border border-[#E5E0D8] text-[#5C5446] rounded-full text-xs md:text-sm font-medium shadow-sm">
              <FaLanguage className="text-[#8E7C68]" /> Multilingual (English & Bengali)
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-white border border-[#E5E0D8] text-[#5C5446] rounded-full text-xs md:text-sm font-medium shadow-sm">
              <FaCheckCircle className="text-emerald-600" /> Peer-Reviewed & Open Access
            </span>
          </div>
          </AnimatedSection>

          <AnimatedSection animation="fade-up" delay={200}>
          {/* Main Title */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-[#1E2530] tracking-tight uppercase mb-4 font-serif">
            LITERARIA
          </h1>
          </AnimatedSection>

          <AnimatedSection animation="fade-up" delay={300}>
          {/* Subtitle */}
          <p className="text-xl sm:text-2xl md:text-3xl text-[#8E7C68] font-serif italic max-w-4xl mx-auto mb-6 font-medium">
            A Multi-Disciplinary Journal for Literature and Science
          </p>

          <div className="w-24 h-1 bg-[#8E7C68] mx-auto rounded-full mb-8"></div>
          </AnimatedSection>

          <AnimatedSection animation="fade-up" delay={400}>
          {/* Tagline / Brief Mission */}
          <p className="text-base sm:text-lg text-[#5C5446] max-w-3xl mx-auto leading-relaxed mb-10 font-serif">
            Dedicated to fostering cross-disciplinary scholarship, bridging empirical scientific inquiry and creative literary exploration. Published yearly online with an upcoming print edition.
          </p>
          </AnimatedSection>

          <AnimatedSection animation="fade-up" delay={500}>
          {/* Quick CTA Buttons */}
          <div className="flex flex-wrap justify-center items-center gap-4">
            <a
              href="#current-issue"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#1E2530] text-white rounded-xl font-bold text-sm sm:text-base shadow-md hover:bg-[#2C384A] hover:shadow-lg hover:-translate-y-0.5 transition-all"
            >
              <FaBookOpen /> Browse Current Issue
            </a>
            <a
              href="/Volume%20II,%20Issue%202026%20%20Call%20For%20Papers%20.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#8E7C68] text-white rounded-xl font-bold text-sm sm:text-base shadow-md hover:bg-[#7D6B57] hover:shadow-lg hover:-translate-y-0.5 transition-all"
            >
              <FaFilePdf /> Call For Contributions (PDF)
            </a>
            <Link
              to="/start-submission"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-white border-2 border-[#8E7C68] text-[#1E2530] rounded-xl font-bold text-sm sm:text-base shadow-sm hover:bg-[#FAF7F2] hover:shadow hover:-translate-y-0.5 transition-all"
            >
              <FaUserEdit className="text-[#8E7C68]" /> Submit Manuscript
            </Link>
            <a
              href="/publisher-policies"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#EFE9DF] text-[#5C5446] rounded-xl font-semibold text-sm sm:text-base hover:bg-[#E5DDCF] hover:text-[#2C2C2C] transition-all"
            >
              <FaShieldAlt className="text-[#8E7C68]" /> Review Policy <FaExternalLinkAlt className="text-xs opacity-70" />
            </a>
          </div>
          </AnimatedSection>
        </div>
      </section>
      </AnimatedSection>

      {/* 3. NOTIFICATIONS & ANNOUNCEMENTS BANNER */}
      <AnimatedSection animation="fade-up" delay={100}>
      <section className="max-w-6xl mx-auto px-4 py-6 relative z-20 w-full">
        <div className="bg-white border-2 border-[#8E7C68]/30 rounded-2xl shadow-xl p-6 sm:p-8 md:p-10 backdrop-blur-sm relative">
          
          {announcements.length > 0 ? (
            (() => {
              const currentAnn = announcements[activeAnnouncementIndex] || announcements[0];
              const isPdf = currentAnn.doc_url && (currentAnn.doc_url.match(/\.pdf$/i) || currentAnn.mime_type?.includes('pdf'));
              const pubDate = currentAnn.published_at 
                ? new Date(currentAnn.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                : 'Recent';

              return (
                <div className="flex flex-col md:flex-row items-start gap-6">
                  <div className="p-4 bg-[#F9F6F0] rounded-2xl text-[#8E7C68] border border-[#E5E0D8] flex-shrink-0 flex items-center justify-center">
                    <FaBullhorn className="w-8 h-8 text-[#1E2530]" />
                  </div>

                  <div className="flex-grow space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-amber-100 text-amber-900 border border-amber-300 font-bold px-3 py-0.5 rounded-full text-xs tracking-wider uppercase">
                          Latest Announcement
                        </span>
                        <span className="text-xs font-semibold text-[#8E7C68]">
                          Published: {pubDate}
                        </span>
                        {currentAnn.admin_name && (
                          <span className="text-xs text-gray-500">
                            • By {currentAnn.admin_name}
                          </span>
                        )}
                      </div>

                      {/* Pagination if multiple announcements */}
                      {announcements.length > 1 && (
                        <div className="flex items-center gap-1 bg-[#FAF7F2] px-2 py-1 rounded-lg border border-[#E5E0D8]">
                          <button
                            type="button"
                            onClick={() => setActiveAnnouncementIndex((prev) => (prev > 0 ? prev - 1 : announcements.length - 1))}
                            className="text-xs px-2 py-0.5 font-bold hover:bg-[#EAE6DF] rounded cursor-pointer"
                            title="Previous Announcement"
                          >
                            ◀
                          </button>
                          <span className="text-xs font-bold text-[#8E7C68] px-1">
                            {activeAnnouncementIndex + 1} / {announcements.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveAnnouncementIndex((prev) => (prev < announcements.length - 1 ? prev + 1 : 0))}
                            className="text-xs px-2 py-0.5 font-bold hover:bg-[#EAE6DF] rounded cursor-pointer"
                            title="Next Announcement"
                          >
                            ▶
                          </button>
                        </div>
                      )}
                    </div>

                    <h2 className="text-xl sm:text-2xl font-bold text-[#1E2530] font-serif leading-snug">
                      {currentAnn.title}
                    </h2>

                    <div className="text-sm sm:text-base text-[#5C5446] leading-relaxed whitespace-pre-line font-serif">
                      {currentAnn.content}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowAnnouncementPopup(true)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1E2530] hover:bg-[#2C384A] text-white rounded-xl font-bold text-xs sm:text-sm shadow transition-all cursor-pointer"
                      >
                        <FaBullhorn className="text-amber-400" /> View Announcement Details
                      </button>

                      {currentAnn.doc_url && (
                        <a
                          href={resolveFileUrl(currentAnn.doc_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#FAF7F2] hover:bg-[#EFE9DF] text-[#1E2530] border border-[#E5E0D8] rounded-xl text-xs sm:text-sm font-semibold transition-all"
                        >
                          {isPdf ? <FaFilePdf className="text-red-600" /> : <FaExpandAlt className="text-[#8E7C68]" />}
                          <span>{isPdf ? 'Download Attachment (PDF)' : 'View Attachment'}</span>
                          <FaExternalLinkAlt className="text-[10px] opacity-70" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()
          ) : (
            /* Fallback Default Milestone Banner */
            <div className="flex flex-col md:flex-row items-start gap-6">
              <div className="p-4 bg-[#F9F6F0] rounded-2xl text-[#8E7C68] border border-[#E5E0D8] flex-shrink-0 flex items-center justify-center">
                <FaBullhorn className="w-8 h-8 text-[#1E2530]" />
              </div>

              <div className="flex-grow">
                <div className="flex flex-wrap items-center gap-3 mb-3">
                  <span className="bg-amber-100 text-amber-900 border border-amber-300 font-bold px-3 py-0.5 rounded-full text-xs tracking-wider uppercase">
                    New Notification
                  </span>
                  <span className="text-xs font-semibold text-[#8E7C68]">Milestone Announcement</span>
                </div>

                <h2 className="text-xl sm:text-2xl font-bold text-[#1E2530] mb-3 font-serif">
                  A Journal of the Department of English, WBSU
                </h2>

                <p className="text-sm sm:text-base text-[#5C5446] leading-relaxed mb-4 font-serif">
                  We’re thrilled to announce that <strong>LITERARIA</strong> now proudly holds an <strong>Department of English, WBSU</strong>, marking a significant milestone in our journey. This achievement underscores our commitment to fostering interdisciplinary scholarship and creativity across literature, science, and beyond.
                </p>

                <p className="text-sm sm:text-base text-[#5C5446] leading-relaxed font-serif">
                  With this call for contributions, we invite young minds and seasoned researchers alike to explore groundbreaking topics—from micro literature to digital humanities, cultural studies, and more. Be part of a pioneering publication that bridges disciplines and enriches the landscape of academic thought.
                </p>
              </div>
            </div>
          )}

        </div>
      </section>
      </AnimatedSection>

      {/* 5. LATEST PUBLISHED ISSUE & TABLE OF CONTENTS */}
      <AnimatedSection animation="fade-up" delay={100}>
      <section id="current-issue" className="max-w-6xl mx-auto px-4 py-8 w-full">
        
        {/* Issue Showcase Header Banner with Cover Art */}
        <div className="bg-white border border-[#EBE6DE] rounded-3xl p-6 sm:p-8 md:p-10 mb-10 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            
            {/* Issue Cover Art */}
            <div className="md:col-span-4 lg:col-span-3 flex justify-center">
              <div
                onClick={() => setActiveModalPoster({
                  src: currentIssueInfo?.coverImg || "/literaria-inaugural-cover.jpg",
                  title: `LITERARIA — ${currentIssueInfo?.title || 'Our Latest Contribution Volume I Issue I (Jan 2026) is live..'}`,
                  subtitle: `Official Issue Cover Artwork • Department of English, WBSU`,
                  downloadName: "Literaria_Vol_1_Issue_1_Cover.jpg",
                  pdfLink: liveArticles[0]?.pdfUrl || null
                })}
                className="relative group cursor-pointer w-full max-w-[210px] rounded-2xl overflow-hidden shadow-md border border-[#E5E0D8] hover:border-[#8E7C68] transform transition-all duration-300 hover:scale-[1.03] bg-white p-1.5"
              >
                <div className="rounded-xl overflow-hidden bg-white relative">
                  <img
                    src={currentIssueInfo?.coverImg || "/literaria-inaugural-cover.jpg"}
                    alt={`${currentIssueInfo?.title || 'Current Issue'} Cover`}
                    className="w-full h-auto max-h-[290px] object-contain block mx-auto"
                    loading="lazy"
                  />
                  <div className="absolute top-2.5 left-2.5 bg-[#1E2530]/90 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-md shadow">
                    Issue Cover
                  </div>
                </div>
              </div>
            </div>

            {/* Issue Details & Metadata */}
            <div className="md:col-span-8 lg:col-span-9 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 bg-[#1E2530] text-white text-[11px] font-bold uppercase tracking-wider rounded-full">
                  LATEST PUBLISHED ISSUE
                </span>
                <span className="px-3 py-1 bg-[#FAF7F2] text-[#8E7C68] border border-[#E5E0D8] text-xs font-semibold rounded-full flex items-center gap-1.5">
                  <FaCalendarAlt className="text-xs" /> {currentIssueInfo?.date || 'July, 2025'}
                </span>
                <span className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold rounded-full flex items-center gap-1.5">
                  <FaCheckCircle className="text-xs text-emerald-600" /> {currentIssueInfo?.articlesCount || liveArticles.length} Articles Published
                </span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1E2530] font-serif leading-tight">
                {currentIssueInfo?.title || 'Our Latest Contribution Volume I Issue I (Jan 2026) is live..'}
              </h2>

              <p className="text-sm sm:text-base text-[#5C5446] leading-relaxed font-serif">
                {currentIssueInfo?.description || 'This edition brings together rigorous cross-disciplinary investigations exploring contemporary mythological literature, cinema, gendered rural agency, folk art traditions, eco-criticism, and transnational identities.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModalPoster({
                    src: currentIssueInfo?.coverImg || "/literaria-inaugural-cover.jpg",
                    title: `LITERARIA — ${currentIssueInfo?.title || 'Current Issue'}`,
                    subtitle: `Official Issue Cover Artwork • Department of English, WBSU`,
                    downloadName: "Literaria_Vol_1_Issue_1_Cover.jpg",
                    pdfLink: liveArticles[0]?.pdfUrl || null
                  })}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#FAF7F2] hover:bg-[#EFE9DF] text-[#1E2530] border border-[#E5E0D8] rounded-lg text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer"
                >
                  <FaQrcode className="text-[#8E7C68]" /> View Cover & Details
                </button>

                <Link
                  to="/current-issue"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#1E2530] hover:bg-[#2C384A] text-white rounded-lg text-xs sm:text-sm font-bold transition-all shadow-sm cursor-pointer"
                >
                  <FaBookOpen /> Jump to Articles ({filteredArticles.length})
                </Link>
              </div>
            </div>

          </div>
        </div>

      </section>
      </AnimatedSection>

      {/* 7. JOURNAL SCOPE, OPEN ACCESS & REVIEW POLICY */}
      <AnimatedSection animation="fade-up" delay={100}>
      <section className="py-16 px-4 max-w-6xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* About Journal Statement */}
          <div className="lg:col-span-2 bg-white p-8 sm:p-10 rounded-2xl border border-[#E5E0D8] shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-[#8E7C68] text-xs font-bold uppercase tracking-widest mb-3">
                <FaBookOpen /> Journal Information & Policy
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E2530] font-serif mb-6">
                About LITERARIA
              </h2>
              <div className="space-y-4 text-sm sm:text-base text-[#5C5446] leading-relaxed font-serif">
                <p>
                  <strong>LITERARIA</strong> is a multilingual (English, Bengali) multi-disciplinary peer-reviewed academic journal for literature and science. LITERARIA follows an Open Access Policy for copyright and licensing.
                </p>
                <p>
                  If you are using or reproducing content from this platform, you need to appropriately cite the author(s) and the journal name.
                </p>
                <p>
                  The journal publishes its issues yearly online. We are going to publish in print version very soon.
                </p>
              </div>

              {/* Key Attributes */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-8 pt-6 border-t border-[#E5E0D8]">
                <div className="flex items-start gap-3">
                  <FaLanguage className="text-[#8E7C68] mt-1 flex-shrink-0 text-base" />
                  <div>
                    <h4 className="text-xs font-bold text-[#1E2530] uppercase">Languages</h4>
                    <p className="text-xs text-gray-500">English & Bengali</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FaCalendarAlt className="text-[#8E7C68] mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-[#1E2530] uppercase">Frequency</h4>
                    <p className="text-xs text-gray-500">Yearly</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FaPrint className="text-[#8E7C68] mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-[#1E2530] uppercase">Formats</h4>
                    <p className="text-xs text-gray-500">Online & Print (Soon)</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#E5E0D8] flex flex-wrap gap-4">
              <Link
                to="/about"
                className="text-sm font-bold text-[#1E2530] hover:text-[#8E7C68] inline-flex items-center gap-1.5 transition-colors"
              >
                Learn More About Aims & Scope <FaArrowRight className="text-xs" />
              </Link>
            </div>
          </div>

          {/* Review Policy & Submission Sidebar */}
          <div className="flex flex-col gap-6">
            
            {/* Review Policy Card */}
            <div className="bg-[#FAF7F2] p-6 sm:p-8 rounded-2xl border-2 border-[#8E7C68]/40 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-[#8E7C68] uppercase tracking-wider mb-2">
                  <FaShieldAlt /> Academic Integrity
                </div>
                <h3 className="text-xl font-bold text-[#1E2530] font-serif mb-3">
                  Review Policy
                </h3>
                <p className="text-sm text-[#5C5446] mb-6 leading-relaxed font-serif">
                  Our rigorous double-blind peer-review policy ensures highest standards of academic rigor, novelty, and interdisciplinary integrity.
                </p>
              </div>

              <a
                href="/publisher-policies"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#1E2530] hover:bg-[#8E7C68] text-white rounded-xl font-bold text-sm transition-all shadow text-center cursor-pointer"
              >
                <FaFilePdf /> Download Review Policy <FaExternalLinkAlt className="text-xs opacity-70" />
              </a>
            </div>

            {/* Citation & Open Access Notice Card */}
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#E5E0D8] shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2">
                <FaQuoteRight /> Open Access
              </div>
              <h3 className="text-lg font-bold text-[#1E2530] mb-2 font-serif">
                Citation & Attribution
              </h3>
              <p className="text-xs text-[#5C5446] leading-relaxed font-serif">
                All articles are freely accessible. Users are required to cite the author(s) and <em>LITERARIA</em> in all reproductions and academic references.
              </p>
              <div className="mt-4 pt-4 border-t border-[#E5E0D8]">
                <Link
                  to="/journal-policies"
                  className="text-xs font-bold text-[#8E7C68] hover:text-[#1E2530] inline-flex items-center gap-1"
                >
                  View All Journal Policies <FaArrowRight className="text-[10px]" />
                </Link>
              </div>
            </div>

          </div>

        </div>
      </section>
      </AnimatedSection>

      {/* 8. FULLSCREEN LIGHTBOX MODAL FOR ANY POSTER / COVER */}
      {activeModalPoster && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fade-in"
          onClick={() => setActiveModalPoster(null)}
        >
          <div 
            className="relative max-w-2xl w-full max-h-[92vh] flex flex-col bg-[#1E2530] border border-gray-700 rounded-2xl overflow-hidden shadow-2xl animate-scaleUp"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex justify-between items-center px-5 py-3.5 bg-[#161B22] border-b border-gray-700 text-white">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 bg-[#8E7C68] text-white rounded">
                  {activeModalPoster.title.split('—')[0] || "Poster"}
                </span>
                <span className="text-sm font-semibold text-gray-300 truncate max-w-md">
                  {activeModalPoster.subtitle || activeModalPoster.title}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setActiveModalPoster(null)}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <FaTimes className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: Scrollable Image (Guaranteed 100% Non-Cropped Fit) */}
            <div className="p-4 overflow-y-auto flex items-center justify-center bg-neutral-950/90 min-h-[300px]">
              <img
                src={activeModalPoster.src}
                alt={activeModalPoster.title}
                className="max-h-[72vh] w-auto max-w-full object-contain rounded-lg shadow-2xl border border-gray-700 mx-auto"
              />
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap justify-between items-center gap-3 px-5 py-3 bg-[#161B22] border-t border-gray-700">
              <a
                href={activeModalPoster.src}
                download={activeModalPoster.downloadName || "cover.png"}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                <FaDownload className="text-xs" /> Save Image
              </a>

              <div className="flex items-center gap-2">
                {activeModalPoster.pdfLink && (
                  <a
                    href={activeModalPoster.pdfLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#8E7C68] hover:bg-[#7D6B57] text-white text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    <FaFilePdf className="text-xs" /> View PDF
                  </a>
                )}
                {activeModalPoster.isCallForContribution ? (
                  <Link
                    to="/start-submission"
                    onClick={() => setActiveModalPoster(null)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-lg transition-colors"
                  >
                    Submit Paper
                  </Link>
                ) : (
                  <Link
                    to="/current-issue"
                    onClick={() => setActiveModalPoster(null)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#8E7C68] hover:bg-[#7D6B57] text-white text-xs sm:text-sm font-bold rounded-lg transition-colors"
                  >
                    View Published Articles
                  </Link>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 9. IN-BROWSER PEER-REVIEWED PDF READER MODAL */}
      {activePdfViewer && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4 animate-fadeIn"
          onClick={() => setActivePdfViewer(null)}
        >
          <div 
            className="bg-[#1E2530] border border-gray-700 rounded-2xl w-full max-w-5xl h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-scaleUp"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Reader Header */}
            <div className="bg-[#161B22] px-4 py-3 border-b border-gray-700 flex justify-between items-center text-white">
              <div className="min-w-0 pr-4">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="bg-emerald-600 text-white text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded">
                    Peer-Reviewed Publication
                  </span>
                  {activePdfViewer.pages && (
                    <span className="text-xs text-gray-400 font-mono">Pages: {activePdfViewer.pages}</span>
                  )}
                  {activePdfViewer.doi && (
                    <span className="text-xs text-[#D4AF37] font-mono hidden sm:inline">{activePdfViewer.doi}</span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-gray-100 truncate max-w-2xl font-serif">
                  {activePdfViewer.title}
                </h4>
                <p className="text-xs text-gray-400">By {activePdfViewer.author}</p>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="text-[11px] text-gray-400 font-mono hidden sm:inline bg-gray-800/80 px-2.5 py-1 rounded border border-gray-700">
                  Protected In-Browser Reader
                </span>

                <button
                  type="button"
                  onClick={() => setActivePdfViewer(null)}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                  aria-label="Close PDF Viewer"
                >
                  <FaTimes className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Embedded Stream Viewer */}
            <div className="flex-1 bg-neutral-900 w-full h-full relative">
              <iframe
                src={`${activePdfViewer.url}#toolbar=0&navpanes=0&scrollbar=1`}
                className="w-full h-full border-0 bg-white"
                title={activePdfViewer.title}
              />
            </div>
          </div>
        </div>
      )}

      {/* 9.5. LOGIN REQUIRED AUTH MODAL (FOR UNLOGGED USERS TRYING TO ACCESS PDF) */}
      {showLoginPrompt && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn"
          onClick={() => {
            setShowLoginPrompt(false);
            setPendingPdfItem(null);
          }}
        >
          <div 
            className="bg-white border border-[#E5E0D8] rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl animate-scaleUp text-center relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top decorative header background */}
            <div className="absolute top-0 inset-x-0 h-2.5 bg-gradient-to-r from-[#D32F2F] via-[#8E7C68] to-[#1E2530]" />

            <button
              type="button"
              onClick={() => {
                setShowLoginPrompt(false);
                setPendingPdfItem(null);
              }}
              className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
              aria-label="Close auth prompt"
            >
              <FaTimes className="w-4 h-4" />
            </button>

            {/* Lock Icon */}
            <div className="w-16 h-16 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-center mx-auto mb-4 text-amber-600 text-2xl shadow-sm">
              <FaLock />
            </div>

            <h3 className="text-xl sm:text-2xl font-bold font-serif text-[#1E2530] mb-2">
              Authentication Required
            </h3>
            
            <p className="text-xs sm:text-sm text-[#5C5446] mb-6 leading-relaxed font-serif">
              Full text PDF viewing, downloading, and archival access requires an active reader or researcher account. Please sign in or register for free.
            </p>

            {/* Buttons */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setShowLoginPrompt(false);
                  navigate('/login');
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#1E2530] hover:bg-[#2C384A] text-white rounded-xl text-sm font-bold transition-all shadow-md cursor-pointer"
              >
                <FaSignInAlt className="text-xs" /> Sign In to Access PDF
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowLoginPrompt(false);
                  navigate('/register');
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#FAF7F2] hover:bg-[#EFE9DF] text-[#1E2530] border border-[#E5E0D8] rounded-xl text-sm font-bold transition-all shadow-xs cursor-pointer"
              >
                <FaUserPlus className="text-xs text-[#8E7C68]" /> Create Free Account
              </button>
            </div>

            <p className="text-[11px] text-gray-400 mt-5 font-mono">
              LITERARIA • Peer-Reviewed Open Access
            </p>
          </div>
        </div>
      )}

      {/* 10. ANNOUNCEMENT POPUP MODAL */}
      {showAnnouncementPopup && announcements.length > 0 && (() => {
        const popupAnn = announcements[activeAnnouncementIndex] || announcements[0];
        const isPdf = popupAnn.doc_url && (popupAnn.doc_url.match(/\.pdf$/i) || popupAnn.mime_type?.includes('pdf'));
        const isImg = popupAnn.doc_url && (popupAnn.doc_url.match(/\.(jpg|jpeg|png|webp|gif|svg)$/i) || popupAnn.mime_type?.includes('image'));
        const pubDate = popupAnn.published_at 
          ? new Date(popupAnn.published_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
          : 'Official Journal Notification';

        return (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
            onClick={handleCloseAnnouncementPopup}
          >
            <div 
              className="bg-[#FAF9F6] border-2 border-[#8E7C68] rounded-3xl max-w-2xl w-full max-h-[90vh] shadow-2xl flex flex-col overflow-hidden animate-scaleUp"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Popup Header */}
              <div className="bg-gradient-to-r from-[#1E2530] to-[#2C384A] text-white p-5 flex justify-between items-center border-b border-gray-700">
                <div className="flex items-center gap-3">
                  <span className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl">
                    <FaBullhorn className="w-5 h-5" />
                  </span>
                  <div>
                    <span className="text-[11px] uppercase tracking-widest text-[#D4AF37] font-bold">
                      Important Journal Announcement
                    </span>
                    <p className="text-xs text-gray-300">{pubDate}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCloseAnnouncementPopup}
                  className="p-2 text-gray-300 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Close Announcement Popup"
                >
                  <FaTimes className="w-5 h-5" />
                </button>
              </div>

              {/* Popup Body */}
              <div className="p-6 sm:p-8 overflow-y-auto space-y-5 flex-1">
                <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#1E2530] leading-tight">
                  {popupAnn.title}
                </h3>

                {/* Attached Image Preview */}
                {isImg && (
                  <div className="rounded-2xl overflow-hidden border border-[#E5E0D8] bg-white shadow-sm max-h-[280px] flex items-center justify-center">
                    <img
                      src={resolveFileUrl(popupAnn.doc_url)}
                      alt={popupAnn.title}
                      className="w-full h-auto max-h-[280px] object-contain"
                    />
                  </div>
                )}

                {/* Announcement Content */}
                <div className="text-sm sm:text-base text-[#4A443D] leading-relaxed font-serif whitespace-pre-line bg-white p-5 rounded-2xl border border-[#E5E0D8] shadow-xs">
                  {popupAnn.content}
                </div>

                {/* Attached Document Notice */}
                {isPdf && (
                  <div className="p-4 bg-amber-50/70 rounded-xl border border-amber-200 flex items-center gap-3">
                    <FaFilePdf className="text-red-600 text-lg flex-shrink-0" />
                    <span className="text-xs font-bold text-amber-950">Official Document Record Verified on File</span>
                  </div>
                )}
              </div>

              {/* Popup Footer */}
              <div className="bg-white p-4 sm:p-5 border-t border-[#E5E0D8] flex flex-col sm:flex-row justify-between items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-[#7A736B] select-none">
                  <input
                    type="checkbox"
                    checked={dontShowAgain}
                    onChange={(e) => setDontShowAgain(e.target.checked)}
                    className="rounded text-[#8E7C68] focus:ring-[#8E7C68] border-gray-300"
                  />
                  <span>Don't show this announcement again today</span>
                </label>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  {popupAnn.doc_url && (
                    <a
                      href={resolveFileUrl(popupAnn.doc_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#FAF7F2] hover:bg-[#EFE9DF] text-[#1E2530] border border-[#E5E0D8] rounded-xl text-xs sm:text-sm font-bold transition-all w-full sm:w-auto cursor-pointer"
                    >
                      <FaFilePdf className="text-red-600" /> View Document <FaExternalLinkAlt className="text-[10px]" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={handleCloseAnnouncementPopup}
                    className="px-5 py-2.5 bg-[#1E2530] hover:bg-[#2C384A] text-white rounded-xl text-xs sm:text-sm font-bold transition-all w-full sm:w-auto shadow-sm cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>

            </div>
          </div>
        );
      })()}

    </div>
  );
};

export default Home;
