import { BaseRepository } from './base.repository';
import { db } from '../database/db-context';
import { FileEntity } from '../database/entities';
import { FileItem } from '../../shared/types';

class FileRepository extends BaseRepository<FileEntity> {
  constructor() {
    super(db.files);
  }

  findBySpecimenId(specimenId: string): FileEntity[] {
    return this.findWhere(f => f.specimenId === specimenId);
  }

  findByUploadedBy(userId: string): FileEntity[] {
    return this.findWhere(f => f.uploadedBy === userId);
  }

  findByMimeType(mimeType: string): FileEntity[] {
    return this.findWhere(f => f.mimeType.startsWith(mimeType));
  }

  findByName(name: string): FileEntity[] {
    return this.findWhere(f => 
      f.originalName.toLowerCase().includes(name.toLowerCase())
    );
  }

  linkToSpecimen(fileId: string, specimenId: string): FileEntity | undefined {
    return this.update(fileId, { specimenId });
  }

  unlinkFromSpecimen(fileId: string): FileEntity | undefined {
    return this.update(fileId, { specimenId: undefined });
  }

  toFileItem(entity: FileEntity): FileItem {
    const uploader = db.users.findById(entity.uploadedBy);
    return {
      ...entity,
      uploadedByName: uploader?.name,
    };
  }

  toFileItems(entities: FileEntity[]): FileItem[] {
    return entities.map(e => this.toFileItem(e));
  }
}

export const fileRepository = new FileRepository();
export default fileRepository;
