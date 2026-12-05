import React from 'react';
import AnimatedSection from '../components/AnimatedSection';
import { FaExternalLinkAlt, FaFilePdf } from 'react-icons/fa';

const CallForPapers = () => {
  return (
    <div className="flex-grow bg-[#F9F6F0] text-[#2C2C2C] py-16 md:py-24 px-4">
      <div className="max-w-4xl mx-auto">
        <AnimatedSection animation="fade-up" delay={0}>
          <div className="text-center">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-[#1E2530] tracking-tight uppercase mb-4 font-serif">
              Call For Papers
            </h1>
            <p className="text-xl sm:text-2xl text-[#8E7C68] font-serif italic mb-6 font-medium">
              Please take a look at our latest Call For Papers
            </p>
            <div className="w-24 h-1 bg-[#8E7C68] mx-auto rounded-full mb-8"></div>
            <p className="text-base sm:text-lg text-[#5C5446] leading-relaxed font-serif mb-8">
              We’re thrilled to announce that we are marking a significant milestone in our journey. This achievement underscores our commitment to fostering interdisciplinary scholarship and creativity across literature, science, and beyond. With this call for contributions, we invite young minds and seasoned researchers alike to explore groundbreaking topics—from micro literature to digital humanities, cultural studies, and more. Be part of a pioneering publication that bridges disciplines and enriches the landscape of academic thought.
            </p>
            <a
              href="https://literaria-ajournaloftheenglishdepartmentwbsu.org/wp-content/uploads/2025/08/CFP_Literaria_Emerging-Trends_20250830_191500_0000.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#1E2530] text-[#F9F6F0] rounded-xl font-bold text-sm hover:bg-[#8E7C68] transition-colors shadow-md"
            >
              <FaFilePdf /> For More Details (CFP PDF) <FaExternalLinkAlt className="text-xs" />
            </a>
          </div>
        </AnimatedSection>
      </div>
    </div>
  );
};

export default CallForPapers;
