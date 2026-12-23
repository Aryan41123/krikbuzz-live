import {
  startSimulator,
  stopSimulator,
} from "../services/simulator.service.js";

export const controlSimulator = (req, res) => {
  const { action } = req.body;
  const { id } = req.params;
  const io = req.app.get("io");

  if (action === "start") {
    const started = startSimulator(id, io);

    return res.status(started ? 200 : 409).json({
      message: started
        ? `Simulator started for ${id}`
        : `Simulator is already running for ${id}`,
    });
  }

  if (action === "stop") {
    const stopped = stopSimulator(id);

    return res.status(stopped ? 200 : 409).json({
      message: stopped
        ? `Simulator stopped for ${id}`
        : `Simulator is not running for ${id}`,
    });
  }

  return res.status(400).json({
    message: "Action must be start or stop",
  });
};