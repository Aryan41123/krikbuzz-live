import dotenv from "dotenv";
import connectDB from "../config/db.js";
import Match from "../models/Match.js";

dotenv.config();

const seedDemoMatch = async () => {
  try {
    await connectDB();

    const existingMatch = await Match.findOne({ matchId: "demo" });

    if (existingMatch) {
      console.log("Demo match already exists.");
      return;
    }

    await Match.create({
      matchId: "demo",
      teams: [
        { name: "India", shortName: "IND" },
        { name: "Australia", shortName: "AUS" },
      ],
      status: "live",
      currentInnings: 1,
      oversLimit: 20,
      innings: [
        {
          number: 1,
          battingTeamIndex: 0,
          bowlingTeamIndex: 1,
          runs: 0,
          wickets: 0,
          legalBalls: 0,
          extras: 0,
          isComplete: false,
        },
      ],
      nextSeq: 1,
    });

    console.log("Demo match created successfully.");
  } catch (error) {
    console.error("Failed to seed demo match:", error);
    process.exitCode = 1;
  } finally {
    process.exit();
  }
};

seedDemoMatch();