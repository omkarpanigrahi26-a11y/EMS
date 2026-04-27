const { Classroom } = require('../models');
const { parseRoomsCSV } = require('../utils/csvParser');
const db = require('../models');

const ROOM_CODE_RE = /^([A-Z])-([0-9])([0-9]{2})$/;
const BLOCK_MAP = { N: 'North', S: 'South', J: 'Junction' };

const addRoom = async (req, res) => {
  try {
    const { raw_code, capacity, has_projector } = req.body;
    
    if (!raw_code) {
      return res.status(400).json({ success: false, message: 'Room code is required' });
    }
    
    const cap = parseInt(capacity);
    if (isNaN(cap) || cap < 1) {
      return res.status(400).json({ success: false, message: 'Valid capacity is required' });
    }

    const match = raw_code.match(ROOM_CODE_RE);
    if (!match) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid format. Expected format: [Block]-[Floor][RoomNumber] (e.g., N-510)' 
      });
    }

    const block = match[1];
    const floor = parseInt(match[2]);
    const room_number = parseInt(match[3]);
    const block_name = BLOCK_MAP[block] || 'Unknown Block';

    const [room, created] = await Classroom.findOrCreate({
      where: { raw_code },
      defaults: {
        block,
        block_name,
        floor,
        room_number,
        capacity: cap,
        has_projector: !!has_projector,
        is_available: true
      }
    });

    if (!created) {
      return res.status(400).json({ success: false, message: `Room ${raw_code} already exists.` });
    }

    res.status(201).json({ success: true, room });
  } catch (err) {
    console.error('Add Room Error:', err);
    res.status(500).json({ success: false, message: 'Failed to add room' });
  }
};

const ingestCSV = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
    
    const results = await parseRoomsCSV(req.file.buffer);
    if (results.errors.length > 0) {
      return res.status(400).json({ success: false, errors: results.errors });
    }

    let importedCount = 0;
    
    // Process insertions safely
    for (const data of results.valid) {
      const [, created] = await Classroom.findOrCreate({
        where: { raw_code: data.raw_code },
        defaults: data
      });
      if (created) importedCount++;
    }

    res.json({ 
      success: true, 
      message: `Successfully ingested ${importedCount} rooms.`,
      ignored: results.valid.length - importedCount
    });
  } catch (err) {
    console.error('Ingest Rooms CSV Error:', err);
    res.status(500).json({ success: false, message: 'Failed to process bulk upload' });
  }
};

const getAllRooms = async (req, res) => {
  try {
    const rooms = await Classroom.findAll({
      order: [
        ['block', 'ASC'],
        ['floor', 'ASC'],
        ['room_number', 'ASC']
      ]
    });
    res.json({ success: true, rooms });
  } catch (err) {
    console.error('Get Rooms Error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch rooms' });
  }
};

module.exports = {
  addRoom,
  ingestCSV,
  getAllRooms
};
