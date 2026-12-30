import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { Vendor } from '../models/Vendor.js';
import { VendorPackage } from '../models/VendorPackage.js';
import { VendorService } from '../models/VendorService.js';
import { VendorAvailability } from '../models/VendorAvailability.js';
import { Review } from '../models/Review.js';

export const listVendors = async (req: Request, res: Response) => {
  try {
    const { category, city, minRating } = req.query;
    const filter: any = { status: 'active' };

    if (category) filter.serviceCategories = category;
    if (city) filter.cities = new RegExp(String(city), 'i');
    if (minRating) filter.rating = { $gte: Number(minRating) };

    const vendors = await Vendor.find(filter).sort({ rating: -1, reviewCount: -1 });
    return res.json(vendors);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to list vendors', error: error.message });
  }
};

export const getVendorById = async (req: Request, res: Response) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });

    const packages = await VendorPackage.find({ vendorId: vendor._id, isActive: true });
    const services = await VendorService.find({ vendorId: vendor._id });
    const reviews = await Review.find({ vendorId: vendor._id }).populate('authorUserId', 'name avatar');

    return res.json({
      vendor,
      packages,
      services,
      reviews
    });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get vendor details', error: error.message });
  }
};

export const getMyVendorProfile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const vendor = await Vendor.findOne({ userId: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'No vendor profile found for this user' });

    const packages = await VendorPackage.find({ vendorId: vendor._id });
    const services = await VendorService.find({ vendorId: vendor._id });
    const availability = await VendorAvailability.find({ vendorId: vendor._id }).sort({ date: 1 });

    return res.json({ vendor, packages, services, availability });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get vendor profile', error: error.message });
  }
};

export const updateVendorProfile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const vendor = await Vendor.findOneAndUpdate(
      { userId: req.user._id },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });

    return res.json(vendor);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to update vendor profile', error: error.message });
  }
};

export const addPackage = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const vendor = await Vendor.findOne({ userId: req.user._id });
    if (!vendor) return res.status(403).json({ message: 'Vendor profile required' });

    const pkg = new VendorPackage({
      ...req.body,
      vendorId: vendor._id
    });
    await pkg.save();

    return res.status(201).json(pkg);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to create package', error: error.message });
  }
};

export const updatePackage = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const vendor = await Vendor.findOne({ userId: req.user._id });
    if (!vendor) return res.status(403).json({ message: 'Vendor profile required' });

    const pkg = await VendorPackage.findOneAndUpdate(
      { _id: req.params.packageId, vendorId: vendor._id },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!pkg) return res.status(404).json({ message: 'Package not found' });

    return res.json(pkg);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to update package', error: error.message });
  }
};

export const deletePackage = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const vendor = await Vendor.findOne({ userId: req.user._id });
    if (!vendor) return res.status(403).json({ message: 'Vendor profile required' });

    const pkg = await VendorPackage.findOneAndDelete({
      _id: req.params.packageId,
      vendorId: vendor._id
    });
    if (!pkg) return res.status(404).json({ message: 'Package not found' });

    return res.json({ message: 'Package deleted successfully' });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to delete package', error: error.message });
  }
};

export const getAvailability = async (req: Request, res: Response) => {
  try {
    const slots = await VendorAvailability.find({
      vendorId: req.params.id
    }).sort({ date: 1 });
    return res.json(slots);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get availability', error: error.message });
  }
};

export const setAvailability = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const vendor = await Vendor.findOne({ userId: req.user._id });
    if (!vendor) return res.status(403).json({ message: 'Vendor profile required' });

    const { date, slot, status, notes } = req.body;
    const dateObj = new Date(date);
    dateObj.setHours(0, 0, 0, 0);

    const slotRecord = await VendorAvailability.findOneAndUpdate(
      { vendorId: vendor._id, date: dateObj, slot: slot || 'full_day' },
      { $set: { status, notes } },
      { upsert: true, new: true }
    );

    return res.json(slotRecord);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to update availability', error: error.message });
  }
};
