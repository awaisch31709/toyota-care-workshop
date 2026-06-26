import mongoose from 'mongoose'

const appointmentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, trim: true, maxlength: 30 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
  carModel: { type: String, required: true, trim: true, maxlength: 80 },
  serviceType: { type: String, required: true, trim: true, maxlength: 80 },
  preferredDate: { type: String, required: true, trim: true },
  preferredTime: { type: String, required: true, trim: true },
  message: { type: String, trim: true, maxlength: 1200, default: '' },
  status: { type: String, default: 'Pending', enum: ['Pending', 'Confirmed', 'Completed', 'Cancelled'] },
}, { timestamps: { createdAt: true, updatedAt: false } })

export default mongoose.model('Appointment', appointmentSchema)
