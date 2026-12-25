export interface IStorageProvider {
  readonly name: 'LOCAL' | 'CLOUDINARY';
  uploadFile(file: Express.Multer.File, folder: string): Promise<string>;
}
