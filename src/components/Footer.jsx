import React from 'react';
import { Link } from 'react-router-dom';
import { FaAward, FaExternalLinkAlt } from 'react-icons/fa';

const Footer = () => {
  return (
    <footer className="bg-[#191F28] text-white pt-12 pb-10 mt-auto border-t border-[#2D3748]">
      
      {/* 1. OFFICIAL PUBLISHER & COPYRIGHT NOTICE (FIRST SECTION IN TIMES NEW ROMAN) */}
      <div className="max-w-6xl mx-auto px-4 text-center mb-12 space-y-3.5 font-['Times_New_Roman',Times,serif] text-[15px] sm:text-[16px] text-gray-300 leading-relaxed border-b border-[#2D3748] pb-10">
        <p className="text-gray-200">
          <strong className="font-bold text-white">Publisher:</strong> Prof. (Dr.) Chandrava Chakravarty (Editor)
        </p>
        
        <p className="text-gray-300 max-w-5xl mx-auto">
          <strong className="font-bold text-white">Publisher Designation:</strong> Professor, Department of English, West Bengal State University
        </p>
        
        <p className="text-gray-300">
          <strong className="font-bold text-white">Publisher's Address:</strong> Berunanpukuria, P.O. Malikapur, Barasat, North 24 Parganas, WB, PIN 700126
        </p>
        
        <p className="text-gray-300">
          <strong className="font-bold text-white">Contact :</strong> 9831953239 <span className="mx-2 text-gray-500">|</span> 
          <strong className="font-bold text-white">Email ID:</strong>{' '}
          <a href="mailto:chandrava09@gmail.com" className="text-[#D4AF37] hover:underline">
            chandrava09@gmail.com
          </a>
        </p>
        
        <p className="text-gray-300 pt-2 text-[14px] sm:text-[15px]">
          Copyright © 2026{' '}
          <a href="http://literaria-ajournaloftheenglishdepartmentwbsu.org/" target="_blank" rel="noopener noreferrer" className="text-[#D4AF37] hover:underline">
            literaria
          </a>{' '}
          | Developed by{' '}
          <a href="http://globeforge.great-site.net/" target="_blank" rel="noopener noreferrer" className="text-[#D4AF37] hover:underline">
            GlobeForge
          </a>
        </p>
      </div>

          </footer>
  );
};

export default Footer;
