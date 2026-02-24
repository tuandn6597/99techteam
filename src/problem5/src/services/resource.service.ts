import { Resource, IResource } from '../models/resource.model';

export interface ResourceFilter {
  name?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

export interface CreateResourceDTO {
  name: string;
  description?: string;
  status?: string;
}

export interface UpdateResourceDTO {
  name?: string;
  description?: string;
  status?: string;
}

export class ResourceService {
  async create(data: CreateResourceDTO): Promise<IResource> {
    return Resource.create(data);
  }

  async findAll(filter: ResourceFilter): Promise<IResource[]> {
    const query: any = {};
    if (filter.name) query.name = { $regex: filter.name, $options: 'i' };
    if (filter.status) query.status = filter.status;

    return Resource.find(query)
      .skip(filter.offset || 0)
      .limit(filter.limit || 10);
  }

  async findById(id: string): Promise<IResource | null> {
    return Resource.findById(id);
  }

  async update(id: string, data: UpdateResourceDTO): Promise<IResource | null> {
    return Resource.findByIdAndUpdate(id, data, { new: true });
  }

  async delete(id: string): Promise<IResource | null> {
    return Resource.findByIdAndDelete(id);
  }
}

export const resourceService = new ResourceService();
