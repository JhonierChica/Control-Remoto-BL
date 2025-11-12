import { useState, useEffect } from "react";
import "./App.css";

function App() {
  const [device, setDevice] = useState(null);
  const [server, setServer] = useState(null);
  const [rxCharacteristic, setRxCharacteristic] = useState(null);
  const [connected, setConnected] = useState(false);
  const [speed, setSpeed] = useState(5);
  const [activeKey, setActiveKey] = useState(null);

  const SERVICE_UUID = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
  const RX_UUID = "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
  const TX_UUID = "6e400003-b5a3-f393-e0a9-e50e24dcca9e";

  async function connectBLE() {
    try {
      const dev = await navigator.bluetooth.requestDevice({
        filters: [{ name: "ESP32-JACC" }],
        optionalServices: [SERVICE_UUID],
      });

      const srv = await dev.gatt.connect();
      const service = await srv.getPrimaryService(SERVICE_UUID);
      const rxChar = await service.getCharacteristic(RX_UUID);

      setDevice(dev);
      setServer(srv);
      setRxCharacteristic(rxChar);
      setConnected(true);
      dev.addEventListener("gattserverdisconnected", () => setConnected(false));
    } catch (err) {
      alert("Error conectando al carro: " + err);
    }
  }

  async function sendCommand(cmd) {
    if (!rxCharacteristic) return;
    const encoder = new TextEncoder();
    await rxCharacteristic.writeValue(encoder.encode(cmd));
  }

  // Control con teclado
  useEffect(() => {
    if (!connected) return;

    const handleKeyDown = (e) => {
      if (e.repeat) return; // Evitar repetición automática
      
      let command = null;
      let key = null;

      switch(e.key.toLowerCase()) {
        case 'w':
        case 'arrowup':
          command = 'W';
          key = 'W';
          break;
        case 's':
        case 'arrowdown':
          command = 'S';
          key = 'S';
          break;
        case 'a':
        case 'arrowleft':
          command = 'A';
          key = 'A';
          break;
        case 'd':
        case 'arrowright':
          command = 'D';
          key = 'D';
          break;
        case ' ':
        case 'p':
          command = 'P';
          key = 'P';
          e.preventDefault(); // Evitar scroll con espacio
          break;
        case '+':
        case '=':
          // Aumentar velocidad
          setSpeed(prev => {
            const newSpeed = Math.min(9, parseInt(prev) + 1);
            sendCommand(newSpeed.toString());
            return newSpeed;
          });
          break;
        case '-':
        case '_':
          // Disminuir velocidad
          setSpeed(prev => {
            const newSpeed = Math.max(0, parseInt(prev) - 1);
            sendCommand(newSpeed.toString());
            return newSpeed;
          });
          break;
      }

      if (command) {
        setActiveKey(key);
        sendCommand(command);
      }
    };

    const handleKeyUp = (e) => {
      const key = e.key.toLowerCase();
      if (['w', 's', 'a', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'p'].includes(key)) {
        setActiveKey(null);
        sendCommand('P'); // Detener al soltar la tecla
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [connected, rxCharacteristic]);

  return (
    <div className="app">
      <div className="header">
        <h1>🚗 Control RC</h1>
        <p>ESP32 Bluetooth Control</p>
      </div>

      {!connected ? (
        <div className="connect-card">
          <button onClick={connectBLE} className="connect-btn">
            🔗 Conectar al Carro
          </button>
        </div>
      ) : (
        <div className="control-card">
          <div className="status">
            <span>Estado:</span>
            <div className="status-info">
              <div className="status-dot"></div>
              <span className="status-text">Conectado</span>
            </div>
          </div>

          <div className="controls-section">
            <h3>DIRECCIÓN</h3>
            <div className="controls-grid">
              <div></div>
              <button 
                onClick={() => sendCommand("W")} 
                className={`btn btn-forward ${activeKey === 'W' ? 'active' : ''}`}
              >
                ↑
              </button>
              <div></div>
              
              <button 
                onClick={() => sendCommand("A")} 
                className={`btn btn-left ${activeKey === 'A' ? 'active' : ''}`}
              >
                ←
              </button>
              <button 
                onClick={() => sendCommand("P")} 
                className={`btn btn-stop ${activeKey === 'P' ? 'active' : ''}`}
              >
                🛑
              </button>
              <button 
                onClick={() => sendCommand("D")} 
                className={`btn btn-right ${activeKey === 'D' ? 'active' : ''}`}
              >
                →
              </button>
              
              <div></div>
              <button 
                onClick={() => sendCommand("S")} 
                className={`btn btn-backward ${activeKey === 'S' ? 'active' : ''}`}
              >
                ↓
              </button>
              <div></div>
            </div>
            <div className="keyboard-hint">
              💡 Usa W/A/S/D o flechas | Espacio=Detener | +/- Velocidad
            </div>
          </div>

          <div className="speed-section">
            <div className="speed-header">
              <span>VELOCIDAD</span>
              <span className="speed-value">{speed}</span>
            </div>
            <input
              type="range"
              min="0"
              max="9"
              value={speed}
              onChange={(e) => {
                setSpeed(e.target.value);
                sendCommand(e.target.value);
              }}
              className="speed-slider"
              style={{
                background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${(speed / 9) * 100}%, #374151 ${(speed / 9) * 100}%, #374151 100%)`
              }}
            />
            <div className="speed-labels">
              <span>Lento</span>
              <span>Rápido</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
