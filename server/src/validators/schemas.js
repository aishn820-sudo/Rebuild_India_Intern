import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required')
});

export const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required').max(120),
    email: z.string().email('Valid email address is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Password must contain at least one letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    college: z.string().min(2, 'College / University is required').max(200),
    designation: z.string().min(2, 'Designation is required').max(150),
    internshipStartDate: z.string().min(1, 'Internship start date is required'),
    phone: z.string().max(40).optional().nullable()
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword']
  });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters')
});

export const createUserSchema = z.object({
  name: z.string().min(2, 'Name is required').max(120),
  email: z.string().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['INTERN', 'DIRECTOR']).default('INTERN'),
  designation: z.string().min(2).max(150).default('Technology & Digital Outreach Intern'),
  reportingTo: z.string().min(2).max(150).default('Bharath GC, Executive Director'),
  internshipDuration: z.string().min(1).max(80).default('1 year'),
  startDate: z.string().optional().nullable(),
  phone: z.string().max(40).optional().nullable(),
  bio: z.string().max(1000).optional().nullable()
});

export const updateUserSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  designation: z.string().min(2).max(150).optional(),
  reportingTo: z.string().min(2).max(150).optional(),
  internshipDuration: z.string().min(1).max(80).optional(),
  startDate: z.string().optional().nullable(),
  phone: z.string().max(40).optional().nullable(),
  bio: z.string().max(1000).optional().nullable(),
  isActive: z.boolean().optional(),
  role: z.enum(['INTERN', 'DIRECTOR']).optional(),
  password: z.string().min(8).optional()
});

export const activitySchema = z.object({
  activityDate: z.string().min(1, 'Activity date is required'),
  responsibilityId: z.coerce.number().int().positive('Responsibility category is required'),
  taskTitle: z.string().min(2, 'Task title is required').max(200),
  detailedDescription: z.string().min(2, 'Detailed description is required').max(5000),
  workPerformed: z.string().min(2, 'Work performed is required').max(5000),
  deliverableOutput: z.string().max(2000).optional().nullable(),
  status: z.enum(['COMPLETED', 'IN_PROGRESS', 'PENDING']).default('IN_PROGRESS'),
  timeSpentHours: z.coerce.number().min(0).max(24).default(0),
  learningTakeaways: z.string().max(3000).optional().nullable(),
  challengesFaced: z.string().max(3000).optional().nullable(),
  nextSteps: z.string().max(3000).optional().nullable(),
  projectId: z.coerce.number().int().positive().optional().nullable(),
  referenceLinks: z.union([z.array(z.string()), z.string()]).optional().nullable()
});

export const projectSchema = z.object({
  name: z.string().min(2, 'Project name is required').max(200),
  description: z.string().min(2, 'Project description is required').max(5000),
  responsibilityId: z.coerce.number().int().positive('Responsibility category is required'),
  startDate: z.string().optional().nullable(),
  expectedCompletionDate: z.string().optional().nullable(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'UNDER_REVIEW', 'COMPLETED', 'ON_HOLD']).default('NOT_STARTED'),
  progressPercentage: z.coerce.number().int().min(0).max(100).optional(),
  manualProgressOverride: z.boolean().optional(),
  notes: z.string().max(5000).optional().nullable(),
  assignedInternIds: z.array(z.coerce.number().int().positive()).optional()
});

export const deliverableSchema = z.object({
  title: z.string().min(2, 'Deliverable title is required').max(200),
  description: z.string().min(2, 'Description is required').max(5000),
  responsibilityId: z.coerce.number().int().positive('Responsibility category is required'),
  projectId: z.coerce.number().int().positive().optional().nullable(),
  activityId: z.coerce.number().int().positive().optional().nullable(),
  submissionDate: z.string().optional().nullable(),
  externalLink: z.string().max(1000).optional().nullable(),
  submissionStatus: z
    .enum(['NOT_SUBMITTED', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'CHANGES_REQUESTED'])
    .optional()
});

export const reviewSchema = z.object({
  status: z.enum(['UNDER_REVIEW', 'APPROVED', 'CHANGES_REQUESTED', 'COMMENT']),
  comments: z.string().min(2, 'Review comments are required').max(4000)
});
