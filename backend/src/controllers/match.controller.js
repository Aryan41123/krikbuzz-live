import { recordDelivery } from "../services/scoring.service.js";
import { deliverySchema } from "../services/delivery.validation.js";
import Match from "../models/Match.js";
import Ball from "../models/Ball.js";
import {
  calculateOvers,
  calculateRunRate,
} from "../utils/scoring.utils.js";

export const getMatches = async (req, res, next) => {
  try {
    const matches = await Match.find().lean();

    const formattedMatches = matches.map((match) => ({
      matchId: match.matchId,
      teams: match.teams,
      status: match.status,
      currentInnings: match.currentInnings,
      innings: match.innings.map((innings) => ({
        ...innings,
        overs: calculateOvers(innings.legalBalls),
        runRate: calculateRunRate(
          innings.runs,
          innings.legalBalls
        ),
      })),
      oversLimit: match.oversLimit,
    }));

    res.status(200).json({ matches: formattedMatches });
  } catch (error) {
    next(error);
  }
};

export const getMatchBalls = async (req, res, next) => {
  try {
    const { id } = req.params;
    const since = Number(req.query.since ?? 0);

    if (
      !Number.isSafeInteger(since) ||
      since < 0
    ) {
      return res.status(400).json({
        message: "since must be a non-negative integer",
      });
    }

    const matchExists = await Match.exists({ matchId: id });

    if (!matchExists) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    const balls = await Ball.find({
      matchId: id,
      seq: { $gt: since },
    })
      .sort({ seq: 1 })
      .lean();

    res.status(200).json({ balls });
  } catch (error) {
    next(error);
  }
};


export const addDelivery = async (req, res, next) => {
  try {
    const validation = deliverySchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        message: "Invalid delivery",
        errors: validation.error.issues,
      });
    }

    const ball = await recordDelivery(
      req.params.id,
      validation.data
    );

    res.status(201).json({
      message: "Delivery recorded successfully",
      ball,
    });
  } catch (error) {
    next(error);
  }
};