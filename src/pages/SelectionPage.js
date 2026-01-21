import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import Epoch from "../components/Epoch";
import StarsSpaceBG from "../ui/StarsSpaceBG";

const satellites = [
  { id: "ns", image: "/satelite-1.png", logo: "/NS-1.png", name: "XD SAT-NS" },
  { id: "nl", image: "/satelite-2.png", logo: "/NL-1.png", name: "XD SAT-NL" },
  { id: "m200", image: "/satelite-3.png", logo: "/M200-1.png", name: "XD SAT-M200" },
  { id: "m400", image: "/satelite-4.png", logo: "/M400-1.png", name: "XD SAT-M400" },
  { id: "m600", image: "/satelite-5.png", logo: "/M600-1.png", name: "XD SAT-M600" },
];

const SatelliteSelectionPage = () => {
  const navigate = useNavigate();
  const [showPopup, setShowPopup] = useState(false);

  const handleLaunchVisualization = () => {
    setShowPopup(true);
  };

  const handleRedirect = () => {
    navigate("/visualization");
  };

  return (
    <div className="p-6 min-h-screen flex flex-col items-center relative overflow-hidden">
      <StarsSpaceBG />

      <div className="absolute top-10 left-10 m-4">
        <img
          src="/logo.png"
          alt="Logo"
          className="w-72 h-18 drop-shadow-[0_0_6px_white] animate-glow"
        />
      </div>

      <style>
        {`
          @keyframes glow {
            0% { filter: drop-shadow(0 0 4px white) drop-shadow(0 0 7px white); }
            100% { filter: drop-shadow(0 0 7px white) drop-shadow(0 0 7px white); }
          }
          @keyframes floatAnimation {
            0% { transform: translateY(0px); }
            50% { transform: translateY(-20px); }
            100% { transform: translateY(0px); }
          }
          @keyframes neonPulse {
            0% { box-shadow: 0 0 5px currentColor; }
            100% { box-shadow: 0 0 15px currentColor, 0 0 25px currentColor; }
          }
          .animate-glow { animation: glow 1s infinite alternate; }
          .hover-glow:hover {
            filter: drop-shadow(0 0 10px white) drop-shadow(0 0 15px white);
          }
          .floating-satellite {
            animation: floatAnimation 3s ease-in-out infinite;
          }
          .neon-glow {
            animation: neonPulse 2s infinite alternate;
          }
          .neon-cyan {
            box-shadow: 0 0 5px #22d3ee;
          }
          .neon-cyan:hover {
            box-shadow: 0 0 15px #22d3ee, 0 0 25px #22d3ee;
            background: transparent !important;
          }
        `}
      </style>

      <Epoch />

      <div className="relative z-10 w-full max-w-7xl mt-16">
        <h1 className="text-3xl font-bold mb-8 text-white glow text-center">
          🛰️ Satellite Telemetry Dashboard
        </h1>

        {/* Satellite Display */}
        <div className="flex justify-between items-center w-full gap-x-24 mb-10">
          {satellites.map((sat) => (
            <div key={sat.id} className="flex flex-col items-center">
              <div className="floating-satellite hover-glow">
                <img
                  src={sat.image}
                  alt={sat.name}
                  className="w-64 h-36 transition-all duration-300"
                />
              </div>
              <span className="text-white mt-3 text-sm font-semibold">
                {sat.name}
              </span>
            </div>
          ))}
        </div>

        {/* Launch Visualization Button */}
        <div className="flex justify-center mb-8">
          <button
            onClick={handleLaunchVisualization}
            className="px-8 py-4 bg-gradient-to-r from-cyan-500/50 to-blue-500/50 backdrop-blur-md text-white font-semibold rounded-lg hover:bg-transparent transition-all duration-300 flex items-center justify-center border border-cyan-400 shadow-[0_0_10px_#22d3ee] hover:shadow-[0_0_20px_#22d3ee,0_0_30px_#22d3ee] hover:border-cyan-300 text-lg min-w-[300px] neon-glow"
          >
            <div className="flex items-center justify-center gap-3">
              <span className="text-2xl">🚀</span>
              <span>Launch Visualization</span>
            </div>
          </button>
        </div>

        {/* Confirmation Popup */}
        {showPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-gradient-to-br from-gray-900 to-gray-800 p-8 rounded-2xl shadow-2xl border border-cyan-500/30 max-w-md w-full"
            >
              <div className="text-center mb-6">
                <div className="text-5xl mb-4">🚀</div>
                <h2 className="text-2xl font-bold text-cyan-300 mb-2">
                  Launch Confirmation
                </h2>
                <p className="text-gray-400">Proceed to visualization dashboard?</p>
              </div>
              
              <div className="mb-6 p-4 bg-black/40 rounded-xl">
                <p className="text-gray-300 text-center">
                  You will be able to select database and collections in the next page.
                </p>
              </div>
              
              <div className="flex gap-3">
                <button
                  onClick={() => setShowPopup(false)}
                  className="flex-1 px-4 py-3 bg-gray-800 hover:bg-gray-700 rounded-xl transition font-semibold border border-gray-600"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRedirect}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-cyan-500/50 to-blue-500/50 backdrop-blur-md text-white font-semibold rounded-lg hover:bg-transparent transition-all duration-300 border border-cyan-400 shadow-[0_0_10px_#22d3ee] hover:shadow-[0_0_20px_#22d3ee,0_0_30px_#22d3ee] hover:border-cyan-300"
                >
                  Launch Now
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default SatelliteSelectionPage;