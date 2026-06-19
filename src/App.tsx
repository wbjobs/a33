import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Home } from "@/pages/Home";
import { Conductor } from "@/pages/Conductor";
import { Player } from "@/pages/Player";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/conductor/:roomId" element={<Conductor />} />
        <Route path="/player/:roomId" element={<Player />} />
      </Routes>
    </Router>
  );
}
