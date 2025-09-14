import express from 'express';
import { PrismaClient } from '@prisma/client';
import { WebSocketServer } from 'ws';
import http from 'http';
import cors from 'cors';

const app = express();
const prisma = new PrismaClient();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

app.use(express.json());
app.use(cors());

// WebSocket server setup
wss.on('connection', ws => {
  console.log('Client connected via WebSocket');
  ws.on('close', () => {
    console.log('Client disconnected');
  });
  ws.on('error', error => console.error('WebSocket error:', error));
});

// Helper function to broadcast vote updates for a specific poll
function broadcastPollUpdate(pollId) {
  prisma.pollOption.findMany({
    where: { pollId: pollId },
    include: {
      _count: {
        select: { votes: true },
      },
    },
  }).then(results => {
    const message = {
      type: 'poll_update',
      pollId: pollId,
      results: results.map(r => ({
        optionId: r.id,
        voteCount: r._count.votes,
      })),
    };
    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  }).catch(error => {
    console.error('Failed to broadcast poll update:', error);
  });
}

// REST API Endpoints

// Create a new user
app.post('/users', async (req, res) => {
  const { userId, name, email, passwordHash } = req.body;
  if (!userId || !name || !email || !passwordHash) {
    return res.status(400).json({ error: 'userId, name, email, and passwordHash are required.' });
  }
  try {
    const existingUser = await prisma.user.findUnique({ where: { id: userId } });
    if (existingUser) {
      return res.status(200).json(existingUser);
    }
    const user = await prisma.user.create({
      data: { id: userId, name, email, passwordHash },
    });
    res.status(201).json(user);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Failed to create user.' });
  }
});

// Get a single user by ID
app.get('/users/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const user = await prisma.user.findUnique({ where: { id } });
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ error: 'User not found.' });
    }
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user.' });
  }
});

// Create a new poll
app.post('/polls', async (req, res) => {
  const { question, options, creatorId } = req.body;
  if (!question || !options || options.length < 2 || !creatorId) {
    return res.status(400).json({ error: 'Question, at least two options, and creatorId are required.' });
  }
  try {
    const poll = await prisma.poll.create({
      data: {
        question,
        creator: { connect: { id: creatorId } },
        options: {
          create: options.map(text => ({ text })),
        },
      },
      include: {
        options: true,
      },
    });
    res.status(201).json(poll);
  } catch (error) {
    console.error('Error creating poll:', error);
    res.status(500).json({ error: 'Failed to create poll.' });
  }
});

// Get all polls
app.get('/polls', async (req, res) => {
  try {
    const polls = await prisma.poll.findMany({
      include: {
        options: {
          include: {
            _count: {
              select: { votes: true },
            },
          },
        },
      },
    });
    if (polls.length === 0) {
      return res.status(404).json({ error: 'No polls found.' });
    }
    res.json(polls);
  } catch (error) {
    console.error('Error fetching polls:', error);
    res.status(500).json({ error: 'Failed to fetch polls.' });
  }
});

// Get a single poll by ID
app.get('/polls/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const poll = await prisma.poll.findUnique({
      where: { id },
      include: {
        options: {
          include: {
            _count: {
              select: { votes: true },
            },
          },
        },
      },
    });
    if (poll) {
      res.json(poll);
    } else {
      res.status(404).json({ error: 'Poll not found.' });
    }
  } catch (error) {
    console.error('Error fetching poll:', error);
    res.status(500).json({ error: 'Failed to fetch poll.' });
  }
});

// Submit a vote
app.post('/votes', async (req, res) => {
  const { userId, pollOptionId } = req.body;

  if (!userId || !pollOptionId) {
    return res.status(400).json({ error: 'userId and pollOptionId are required.' });
  }
  
  try {
    const poll = await prisma.pollOption.findUnique({
      where: { id: pollOptionId },
      select: { pollId: true }
    });

    if (!poll) {
      return res.status(404).json({ error: 'Poll option not found.' });
    }

    const existingVote = await prisma.vote.findFirst({
      where: {
        userId: userId,
        pollOption: {
          pollId: poll.pollId,
        },
      },
    });

    if (existingVote) {
      return res.status(409).json({ error: 'You have already voted on this poll.' });
    }

    const vote = await prisma.vote.create({
      data: {
        user: { connect: { id: userId } },
        pollOption: { connect: { id: pollOptionId } },
      },
    });

    broadcastPollUpdate(poll.pollId);

    res.status(201).json(vote);
  } catch (error) {
    console.error('Error submitting vote:', error);
    res.status(500).json({ error: 'Failed to submit vote.' });
  }
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
