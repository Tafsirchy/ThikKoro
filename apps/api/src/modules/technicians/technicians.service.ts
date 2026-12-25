import type { AuthPayload } from '../../domain/types.js';
import { getStorageProvider } from '../../providers/storage/storage.factory.js';
import { getStore } from '../../repositories/index.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../../shared/errors.js';

export const techniciansService = {
  async listPublic(filter: { area?: string; category?: string }) {
    const store = getStore();
    return store.listPublicTechnicians({
      area: filter.area,
      categorySlug: filter.category,
    });
  },

  async getDetail(id: string) {
    const store = getStore();
    const detail = await store.getPublicTechnicianDetail(id);
    if (!detail) throw new NotFoundError('Technician not found.');
    return detail;
  },

  async getMyServices(viewer: AuthPayload) {
    if (!viewer.technicianProfileId) throw new ForbiddenError('Technician profile required.');
    const store = getStore();
    const [services, categories] = await Promise.all([
      store.listTechnicianServices(viewer.technicianProfileId),
      store.listCategories(true),
    ]);
    const catMap = new Map(categories.map((c) => [c.id, c]));
    return services.map((s) => ({
      ...s,
      categorySlug: catMap.get(s.categoryId)?.slug ?? '',
      categoryNameEn: catMap.get(s.categoryId)?.nameEn ?? 'General',
      categoryNameBn: catMap.get(s.categoryId)?.nameBn ?? 'সাধারণ',
    }));
  },

  async createService(
    viewer: AuthPayload,
    input: { categorySlug: string; title: string; baseVisitFee: number; description: string },
  ) {
    if (!viewer.technicianProfileId) throw new ForbiddenError('Technician profile required.');
    const store = getStore();
    const category = await store.findCategoryBySlug(input.categorySlug);
    if (!category) throw new NotFoundError('Service category not found.');
    return store.createTechnicianService(viewer.technicianProfileId, {
      categoryId: category.id,
      title: input.title,
      baseVisitFee: input.baseVisitFee,
      description: input.description,
    });
  },

  async updateService(
    viewer: AuthPayload,
    serviceId: string,
    input: { title?: string; baseVisitFee?: number; description?: string; isActive?: boolean },
  ) {
    if (!viewer.technicianProfileId) throw new ForbiddenError('Technician profile required.');
    return getStore().updateTechnicianService(serviceId, viewer.technicianProfileId, input);
  },

  async deleteService(viewer: AuthPayload, serviceId: string) {
    if (!viewer.technicianProfileId) throw new ForbiddenError('Technician profile required.');
    await getStore().deleteTechnicianService(serviceId, viewer.technicianProfileId);
  },

  async submitVerification(
    viewer: AuthPayload,
    input: {
      bio?: string;
      experienceYears?: number;
      nidNumber: string;
      skills: string[];
      serviceAreas: string[];
      nidFrontUrl?: string;
      nidBackUrl?: string;
      selfieUrl?: string;
    },
    files?: {
      nidFront?: Express.Multer.File[];
      nidBack?: Express.Multer.File[];
      selfie?: Express.Multer.File[];
    },
  ) {
    if (!viewer.technicianProfileId) throw new ForbiddenError('Technician profile required.');
    const storage = getStorageProvider();

    const nidFrontUrl = files?.nidFront?.[0]
      ? await storage.uploadFile(files.nidFront[0], 'kyc')
      : input.nidFrontUrl;
    const nidBackUrl = files?.nidBack?.[0]
      ? await storage.uploadFile(files.nidBack[0], 'kyc')
      : input.nidBackUrl;
    const selfieUrl = files?.selfie?.[0]
      ? await storage.uploadFile(files.selfie[0], 'kyc')
      : input.selfieUrl;

    if (!nidFrontUrl || !nidBackUrl || !selfieUrl) {
      throw new ValidationError('NID front, NID back, and live selfie images are required.');
    }

    return getStore().submitTechnicianVerification(viewer.technicianProfileId, {
      bio: input.bio,
      experienceYears: input.experienceYears,
      nidNumber: input.nidNumber,
      nidFrontUrl,
      nidBackUrl,
      selfieUrl,
      skills: input.skills,
      serviceAreas: input.serviceAreas,
    });
  },
};
