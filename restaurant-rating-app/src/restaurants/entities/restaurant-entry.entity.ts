import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { User } from '../../users/user.entity.js';
import { RestaurantStatus } from '../restaurant-status.js';
import { Restaurant } from './restaurant.entity.js';

@Entity('restaurant_entries')
@Unique(['userId', 'restaurantId'])
@Index(['userId', 'status'])
export class RestaurantEntry {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ name: 'restaurant_id', type: 'integer' })
  restaurantId: number;

  @ManyToOne(() => Restaurant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'restaurant_id' })
  restaurant: Restaurant;

  @Column({ type: 'text', nullable: true })
  note: string | null;

  @Column({ type: 'integer', nullable: true })
  priority: number | null;

  @Column({
    type: 'simple-enum',
    enum: RestaurantStatus,
    default: RestaurantStatus.WantToVisit,
  })
  status: RestaurantStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
